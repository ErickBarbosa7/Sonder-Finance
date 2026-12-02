import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/theme/sonder_colors.dart';
import 'package:sonder_mobile/core/widgets/empty_state.dart';
import 'package:sonder_mobile/features/requests/data/requests_repository.dart';
import 'package:sonder_mobile/features/requests/presentation/request_card.dart';

const _filters = <(String?, String)>[
  (null, 'Todas'),
  ('pending', 'Pendientes'),
  ('approved', 'Aprobadas'),
  ('rejected', 'Rechazadas'),
];

class RequestsScreen extends ConsumerWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final list = ref.watch(myRequestsProvider);
    final filter = ref.watch(requestsFilterProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Mis solicitudes')),
      floatingActionButton: FloatingActionButton.extended(
        heroTag: 'fab-requests',
        onPressed: () => context.push('/solicitudes/nueva'),
        icon: const Icon(Icons.add),
        label: const Text('Nueva solicitud'),
      ),
      body: Column(
        children: [
          SizedBox(
            height: 48,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: SonderSpacing.lg),
              children: [
                for (final (value, label) in _filters)
                  Padding(
                    padding: const EdgeInsets.only(right: SonderSpacing.sm),
                    child: ChoiceChip(
                      label: Text(label),
                      selected: filter == value,
                      onSelected: (_) =>
                          ref.read(requestsFilterProvider.notifier).set(value),
                    ),
                  ),
              ],
            ),
          ),
          Expanded(
            child: RefreshIndicator(
              onRefresh: () => ref.refresh(myRequestsProvider.future),
              child: list.when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (e, _) => _ErrorView(
                  message: '$e',
                  onRetry: () => ref.invalidate(myRequestsProvider),
                ),
                data: (items) => items.isEmpty
                    ? ListView(
                        children: [
                          EmptyState(
                            icon: Icons.receipt_long_outlined,
                            title: filter == null
                                ? 'Aún no tienes solicitudes'
                                : 'Nada por aquí',
                            message: filter == null
                                ? 'Toca “Nueva solicitud” para pedir lo que necesitas.'
                                : 'No tienes solicitudes con este estado.',
                          ),
                        ],
                      )
                    : ListView.separated(
                        padding: const EdgeInsets.fromLTRB(
                          SonderSpacing.lg,
                          SonderSpacing.sm,
                          SonderSpacing.lg,
                          96,
                        ),
                        itemCount: items.length,
                        separatorBuilder: (_, _) =>
                            const SizedBox(height: SonderSpacing.md),
                        itemBuilder: (_, i) => RequestCard(
                          request: items[i],
                          onTap: () =>
                              context.push('/solicitudes/${items[i].id}'),
                        ),
                      ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ErrorView extends StatelessWidget {
  const new({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(SonderSpacing.xxl),
      children: [
        const Icon(Icons.cloud_off, size: 40, color: SonderColors.gray500),
        const SizedBox(height: SonderSpacing.md),
        Text(message, textAlign: TextAlign.center),
        const SizedBox(height: SonderSpacing.lg),
        Center(
          child: OutlinedButton(
            onPressed: onRetry,
            child: const Text('Reintentar'),
          ),
        ),
      ],
    );
  }
}
