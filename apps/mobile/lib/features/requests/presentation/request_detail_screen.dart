import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/format/format.dart';
import 'package:sonder_mobile/core/network/api_exception.dart';
import 'package:sonder_mobile/core/theme/sonder_colors.dart';
import 'package:sonder_mobile/core/widgets/status_badge.dart';
import 'package:sonder_mobile/features/requests/data/requests_repository.dart';
import 'package:sonder_mobile/features/requests/domain/purchase_request.dart';

class RequestDetailScreen extends ConsumerWidget {
  const new({required this.id, super.key});

  final int id;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detail = ref.watch(requestDetailProvider(id));
    return Scaffold(
      appBar: AppBar(title: Text(detail.value?.folio ?? 'Solicitud')),
      body: detail.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('$e')),
        data: (r) => RefreshIndicator(
          onRefresh: () => ref.refresh(requestDetailProvider(id).future),
          child: _Body(request: r),
        ),
      ),
    );
  }
}

class _Body extends ConsumerWidget {
  const new({required this.request});

  final PurchaseRequest request;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final text = Theme.of(context).textTheme;
    final r = request;
    final muted = text.bodyMedium?.copyWith(color: SonderColors.gray500);

    return ListView(
      padding: const EdgeInsets.all(SonderSpacing.lg),
      children: [
        StatusBadge(status: r.status),
        const SizedBox(height: SonderSpacing.sm),
        Text(r.title, style: text.headlineSmall),
        const SizedBox(height: SonderSpacing.xs),
        Text(
          'Prioridad ${priorityLabels[r.priority]?.toLowerCase()} · '
          'la necesitas el ${formatDate(r.neededBy)}',
          style: muted,
        ),
        const SizedBox(height: SonderSpacing.xl),
        Text('Artículos', style: text.titleMedium),
        const SizedBox(height: SonderSpacing.sm),
        Card(
          child: Column(
            children: [
              for (final (i, item) in r.items.indexed) ...[
                if (i > 0) const Divider(height: 1),
                ListTile(
                  title: Text(item.description),
                  subtitle: Text(
                    '${_qty(item.quantity)} ${item.unit}'
                    '${item.estimatedUnitPrice != null ? ' · ${formatMoney(item.estimatedUnitPrice!)} c/u' : ''}',
                  ),
                ),
              ],
              if (r.totalEstimated > 0) ...[
                const Divider(height: 1),
                ListTile(
                  title: const Text('Total estimado'),
                  trailing: Text(
                    formatMoney(r.totalEstimated),
                    style: text.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
        if (r.justification != null) ...[
          const SizedBox(height: SonderSpacing.xl),
          Text('Justificación', style: text.titleMedium),
          const SizedBox(height: SonderSpacing.sm),
          Text(r.justification!),
        ],
        const SizedBox(height: SonderSpacing.xl),
        Text('Seguimiento', style: text.titleMedium),
        const SizedBox(height: SonderSpacing.md),
        _Timeline(entries: r.timeline),
        if (r.canCancel) ...[
          const SizedBox(height: SonderSpacing.xxl),
          OutlinedButton(
            style: OutlinedButton.styleFrom(
              foregroundColor: SonderColors.danger600,
            ),
            onPressed: () => _cancel(context, ref),
            child: const Text('Cancelar solicitud'),
          ),
        ],
        const SizedBox(height: SonderSpacing.xl),
      ],
    );
  }

  String _qty(double q) =>
      q == q.roundToDouble() ? q.toInt().toString() : q.toString();

  Future<void> _cancel(BuildContext context, WidgetRef ref) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('¿Cancelar esta solicitud?'),
        content: const Text('Ya no se revisará ni se comprará.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c, false),
            child: const Text('No'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(c, true),
            child: const Text('Sí, cancelar'),
          ),
        ],
      ),
    );
    if (!(ok ?? false)) return;
    try {
      await ref.read(requestsRepositoryProvider).cancel(request.id);
      ref
        ..invalidate(requestDetailProvider(request.id))
        ..invalidate(myRequestsProvider);
    } on ApiException catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }
}

const _timelineLabels = {
  'pending': 'Solicitud enviada',
  'approved': 'Aprobada',
  'rejected': 'Rechazada',
  'cancelled': 'Cancelada',
  'in_sourcing': 'En cotización',
  'ordered': 'Orden de compra emitida',
  'completed': 'Recibida y cerrada',
};

class _Timeline extends StatelessWidget {
  const new({required this.entries});

  final List<TimelineEntry> entries;

  Color _color(String s) => switch (s) {
    'approved' || 'completed' => SonderColors.success600,
    'rejected' || 'cancelled' => SonderColors.danger600,
    'pending' => SonderColors.warning500,
    _ => SonderColors.primary600,
  };

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Column(
      children: [
        for (final (i, e) in entries.indexed)
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Column(
                  children: [
                    Container(
                      width: 14,
                      height: 14,
                      margin: const EdgeInsets.only(top: 3),
                      decoration: BoxDecoration(
                        color: _color(e.status),
                        shape: BoxShape.circle,
                      ),
                    ),
                    if (i < entries.length - 1)
                      const Expanded(
                        child: VerticalDivider(
                          width: 14,
                          thickness: 1.5,
                          color: SonderColors.gray200,
                        ),
                      ),
                  ],
                ),
                const SizedBox(width: SonderSpacing.md),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.only(bottom: SonderSpacing.lg),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _timelineLabels[e.status] ?? e.status,
                          style: text.titleSmall,
                        ),
                        Text(
                          '${e.by ?? 'Sistema'} · ${formatDateTime(e.at)}',
                          style: text.bodySmall?.copyWith(
                            color: SonderColors.gray500,
                          ),
                        ),
                        if (e.comment != null) ...[
                          const SizedBox(height: SonderSpacing.sm),
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(SonderSpacing.md),
                            decoration: BoxDecoration(
                              color: SonderColors.gray100,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text('“${e.comment}”'),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}
