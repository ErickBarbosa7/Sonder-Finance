import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/format/format.dart';
import 'package:sonder_mobile/core/network/api_exception.dart';
import 'package:sonder_mobile/core/theme/sonder_colors.dart';
import 'package:sonder_mobile/core/validation/validators.dart';
import 'package:sonder_mobile/features/requests/data/requests_repository.dart';
import 'package:sonder_mobile/features/requests/domain/purchase_request.dart';

/// Flujo de 2 pasos: 1) Qué necesitas  2) Detalles y envío.
class NewRequestScreen extends ConsumerStatefulWidget {
  const new({super.key});

  @override
  ConsumerState<NewRequestScreen> createState() => _NewRequestScreenState();
}

class _ItemDraft {
  final description = TextEditingController();
  final quantity = TextEditingController(text: '1');
  final price = TextEditingController();
  String unit = defaultUnit;

  void dispose() {
    description.dispose();
    quantity.dispose();
    price.dispose();
  }
}

class _NewRequestScreenState extends ConsumerState<NewRequestScreen> {
  final _itemsKey = GlobalKey<FormState>();
  final _detailsKey = GlobalKey<FormState>();
  final _items = [_ItemDraft()];
  final _title = TextEditingController();
  final _justification = TextEditingController();
  String _priority = 'normal';
  DateTime _neededBy = DateTime.now().add(const Duration(days: 3));
  int _step = 0;
  bool _sending = false;

  @override
  void dispose() {
    for (final i in _items) {
      i.dispose();
    }
    _title.dispose();
    _justification.dispose();
    super.dispose();
  }

  double get _total => _items.fold(0, (sum, i) {
    final q = double.tryParse(i.quantity.text) ?? 0;
    final p = double.tryParse(i.price.text) ?? 0;
    return sum + q * p;
  });

  void _next() {
    if (!_itemsKey.currentState!.validate()) return;
    if (_title.text.trim().isEmpty) {
      _title.text = _items.first.description.text.trim();
    }
    setState(() => _step = 1);
  }

  Future<void> _submit() async {
    if (_sending || !_detailsKey.currentState!.validate()) return;
    setState(() => _sending = true);
    try {
      final created = await ref
          .read(requestsRepositoryProvider)
          .create(
            title: _title.text.trim(),
            priority: _priority,
            neededBy: _neededBy,
            justification: _justification.text.trim().isEmpty
                ? null
                : _justification.text.trim(),
            items: [
              for (final i in _items)
                RequestItem(
                  description: i.description.text.trim(),
                  quantity: double.parse(i.quantity.text),
                  unit: i.unit,
                  estimatedUnitPrice: double.tryParse(i.price.text),
                ),
            ],
          );
      // Spec 056: Inicio y la lista deben mostrar la solicitud nueva; un filtro activo la ocultaría.
      ref.read(requestsFilterProvider.notifier).set(null);
      ref
        ..invalidate(allMyRequestsProvider)
        ..invalidate(myRequestsProvider);
      if (!mounted) return;
      await showDialog<void>(
        context: context,
        builder: (c) => AlertDialog(
          icon: const Icon(
            Icons.check_circle,
            color: SonderColors.success600,
            size: 48,
          ),
          title: Text('Solicitud ${created.folio} enviada'),
          content: const Text('Te avisaremos cuando sea revisada.'),
          actions: [
            FilledButton(
              onPressed: () => Navigator.pop(c),
              child: const Text('Entendido'),
            ),
          ],
        ),
      );
      if (mounted) context.pushReplacement('/solicitudes/${created.id}');
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.message)));
      }
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      // Spec 056: mientras se envía no se puede salir (la solicitud se crearía sin avisar).
      canPop: _step == 0 && !_sending,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && !_sending) setState(() => _step = 0);
      },
      child: Scaffold(
        appBar: AppBar(
          title: Text(_step == 0 ? '¿Qué necesitas?' : 'Detalles'),
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(4),
            child: LinearProgressIndicator(
              value: (_step + 1) / 2,
              semanticsLabel: 'Paso ${_step + 1} de 2',
            ),
          ),
        ),
        body: SafeArea(child: _step == 0 ? _itemsStep() : _detailsStep()),
        bottomNavigationBar: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(SonderSpacing.lg),
            child: _step == 0
                ? FilledButton(onPressed: _next, child: const Text('Continuar'))
                : FilledButton(
                    onPressed: _sending ? null : _submit,
                    child: Text(_sending ? 'Enviando…' : 'Enviar solicitud'),
                  ),
          ),
        ),
      ),
    );
  }

  Widget _itemsStep() {
    return Form(
      key: _itemsKey,
      child: ListView(
        padding: const EdgeInsets.all(SonderSpacing.lg),
        children: [
          for (final (i, item) in _items.indexed) ...[
            _ItemCard(
              index: i,
              item: item,
              onRemove: _items.length > 1
                  ? () => setState(() => _items.removeAt(i).dispose())
                  : null,
              onChanged: () => setState(() {}),
            ),
            const SizedBox(height: SonderSpacing.md),
          ],
          OutlinedButton.icon(
            onPressed: () => setState(() => _items.add(_ItemDraft())),
            icon: const Icon(Icons.add),
            label: const Text('Agregar otro artículo'),
          ),
          if (_total > 0) ...[
            const SizedBox(height: SonderSpacing.lg),
            Text(
              'Total estimado: ${formatMoney(_total)}',
              textAlign: TextAlign.end,
              style: Theme.of(context).textTheme.titleMedium,
            ),
          ],
        ],
      ),
    );
  }

  Widget _detailsStep() {
    final text = Theme.of(context).textTheme;
    return Form(
      key: _detailsKey,
      child: ListView(
        padding: const EdgeInsets.all(SonderSpacing.lg),
        children: [
          TextFormField(
            controller: _title,
            maxLength: Limits.title,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(
              labelText: 'Título de la solicitud',
              helperText: 'Ej. Material para losa nivel 2',
            ),
            validator: (v) =>
                (v == null || v.trim().isEmpty) ? 'Escribe un título.' : null,
          ),
          const SizedBox(height: SonderSpacing.xl),
          Text('Prioridad', style: text.titleSmall),
          const SizedBox(height: SonderSpacing.sm),
          SegmentedButton<String>(
            showSelectedIcon: false,
            segments: [
              for (final e in priorityLabels.entries)
                ButtonSegment(value: e.key, label: Text(e.value)),
            ],
            selected: {_priority},
            onSelectionChanged: (s) => setState(() => _priority = s.first),
          ),
          const SizedBox(height: SonderSpacing.xl),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(Icons.event),
            title: const Text('¿Para cuándo la necesitas?'),
            subtitle: Text(formatDate(_neededBy)),
            trailing: const Icon(Icons.chevron_right),
            onTap: () async {
              final now = DateTime.now();
              final picked = await showDatePicker(
                context: context,
                initialDate: _neededBy,
                firstDate: DateTime(now.year, now.month, now.day),
                lastDate: now.add(const Duration(days: 365)),
              );
              if (picked != null) setState(() => _neededBy = picked);
            },
          ),
          const SizedBox(height: SonderSpacing.lg),
          TextFormField(
            controller: _justification,
            maxLines: 3,
            maxLength: Limits.justification,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(
              labelText: 'Justificación (opcional)',
              helperText: 'Ayuda al aprobador a decidir más rápido.',
            ),
          ),
          const SizedBox(height: SonderSpacing.xl),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(SonderSpacing.lg),
              child: Row(
                children: [
                  Text(
                    '${_items.length} '
                    '${_items.length == 1 ? 'artículo' : 'artículos'}',
                  ),
                  const Spacer(),
                  if (_total > 0)
                    Text(formatMoney(_total), style: text.titleMedium),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ItemCard extends StatelessWidget {
  const new({
    required this.index,
    required this.item,
    required this.onChanged,
    this.onRemove,
  });

  final int index;
  final _ItemDraft item;
  final VoidCallback onChanged;
  final VoidCallback? onRemove;

  @override
  Widget build(BuildContext context) {
    final decimals = moneyFormatters();
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(SonderSpacing.lg),
        child: Column(
          children: [
            Row(
              children: [
                Text(
                  'Artículo ${index + 1}',
                  style: Theme.of(context).textTheme.titleSmall,
                ),
                const Spacer(),
                if (onRemove != null)
                  IconButton(
                    tooltip: 'Quitar artículo',
                    onPressed: onRemove,
                    icon: const Icon(Icons.delete_outline),
                  ),
              ],
            ),
            TextFormField(
              controller: item.description,
              maxLength: Limits.itemDescription,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(
                labelText: 'Descripción',
                hintText: 'Ej. Papel bond carta, caja con 10 paquetes',
              ),
              validator: (v) => (v == null || v.trim().isEmpty)
                  ? 'Describe el artículo.'
                  : null,
            ),
            const SizedBox(height: SonderSpacing.md),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: TextFormField(
                    controller: item.quantity,
                    keyboardType: const TextInputType.numberWithOptions(
                      decimal: true,
                    ),
                    inputFormatters: decimals,
                    decoration: const InputDecoration(labelText: 'Cantidad'),
                    onChanged: (_) => onChanged(),
                    validator: (v) =>
                        amountError(v, max: Limits.maxQuantity.toDouble()) ??
                        unitQuantityError(item.unit, v, item.description.text),
                  ),
                ),
                const SizedBox(width: SonderSpacing.md),
                Expanded(
                  child: DropdownButtonFormField<String>(
                    initialValue: item.unit,
                    borderRadius: BorderRadius.circular(12),
                    dropdownColor: Colors.white,
                    elevation: 3,
                    icon: const Icon(
                      Icons.keyboard_arrow_down_rounded,
                      color: SonderColors.gray500,
                    ),
                    decoration: const InputDecoration(labelText: 'Unidad'),
                    items: [
                      for (final u in purchaseUnits)
                        DropdownMenuItem(value: u.value, child: Text(u.value)),
                    ],
                    onChanged: (u) {
                      item.unit = u ?? item.unit;
                      onChanged();
                    },
                  ),
                ),
              ],
            ),
            const SizedBox(height: SonderSpacing.md),
            TextFormField(
              controller: item.price,
              keyboardType: const TextInputType.numberWithOptions(
                decimal: true,
              ),
              inputFormatters: decimals,
              onChanged: (_) => onChanged(),
              validator: (v) => amountError(
                v,
                max: Limits.maxUnitPrice.toDouble(),
                required: false,
              ),
              decoration: const InputDecoration(
                labelText: 'Precio unitario estimado (opcional)',
                prefixText: r'$ ',
              ),
            ),
          ],
        ),
      ),
    );
  }
}
