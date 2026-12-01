import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/format/format.dart';
import 'package:sonder_mobile/core/theme/sonder_colors.dart';
import 'package:sonder_mobile/core/widgets/empty_state.dart';
import 'package:sonder_mobile/core/widgets/sonder_logo.dart';
import 'package:sonder_mobile/core/widgets/status_badge.dart';
import 'package:sonder_mobile/features/auth/presentation/auth_controller.dart';
import 'package:sonder_mobile/features/requests/data/requests_repository.dart';
import 'package:sonder_mobile/features/requests/domain/purchase_request.dart';

/// Spec 027 · Home dashboard del solicitante.
class HomeScreen extends ConsumerWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(authControllerProvider).value;
    final requests = ref.watch(allMyRequestsProvider);
    final text = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(title: const SonderLogo()),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => context.push('/solicitudes/nueva'),
        icon: const Icon(Icons.add),
        label: const Text('Nueva solicitud'),
      ),
      body: RefreshIndicator(
        onRefresh: () => ref.refresh(allMyRequestsProvider.future),
        child: ListView(
          padding: const EdgeInsets.fromLTRB(
            SonderSpacing.lg,
            SonderSpacing.lg,
            SonderSpacing.lg,
            96,
          ),
          children: [
            Text(
              'Hola, ${session?.firstName ?? ''}',
              style: text.headlineSmall,
            ),
            const SizedBox(height: SonderSpacing.xs),
            Text(
              [
                session?.companyName,
                session?.departmentName,
              ].whereType<String>().join(' · '),
              style: text.bodyMedium?.copyWith(color: SonderColors.gray500),
            ),
            const SizedBox(height: SonderSpacing.xl),
            requests.when(
              loading: () => const _HomeSkeleton(),
              error: (_, _) => const SizedBox.shrink(),
              data: (items) => items.isEmpty
                  ? const _EmptyHome()
                  : _HomeContent(requests: items),
            ),
          ],
        ),
      ),
    );
  }
}

// ── Dashboard con datos ───────────────────────────────────────────────────────

class _HomeContent extends ConsumerWidget {
  const new({required this.requests, super.key});

  final List<PurchaseRequest> requests;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final pending = requests
        .where((r) => r.status == 'pending' || r.status == 'changes_requested')
        .length;
    final approved = requests
        .where(
          (r) =>
              r.status == 'approved' ||
              r.status == 'in_sourcing' ||
              r.status == 'ordered' ||
              r.status == 'completed',
        )
        .length;
    final rejected = requests
        .where((r) => r.status == 'rejected' || r.status == 'cancelled')
        .length;
    final recent = requests.take(5).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            _CounterCard(
              label: 'Pendientes',
              count: pending,
              color: SonderColors.warning500,
              filter: 'pending',
            ),
            const SizedBox(width: SonderSpacing.sm),
            _CounterCard(
              label: 'Aprobadas',
              count: approved,
              color: SonderColors.success600,
              filter: 'approved',
            ),
            const SizedBox(width: SonderSpacing.sm),
            _CounterCard(
              label: 'Rechazadas',
              count: rejected,
              color: SonderColors.danger600,
              filter: 'rejected',
            ),
          ],
        ),
        const SizedBox(height: SonderSpacing.xl),
        Text(
          'Recientes',
          style: Theme.of(context).textTheme.titleMedium,
        ),
        const SizedBox(height: SonderSpacing.xs),
        const Divider(height: 1),
        for (final r in recent)
          _RecentTile(request: r),
      ],
    );
  }
}

class _CounterCard extends ConsumerWidget {
  const new({
    required this.label,
    required this.count,
    required this.color,
    required this.filter,
    super.key,
  });

  final String label;
  final int count;
  final Color color;
  final String filter;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final text = Theme.of(context).textTheme;
    return Expanded(
      child: Card(
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () {
            ref.read(requestsFilterProvider.notifier).set(filter);
            context.go('/solicitudes');
          },
          child: Padding(
            padding: const EdgeInsets.symmetric(
              vertical: SonderSpacing.md,
              horizontal: SonderSpacing.sm,
            ),
            child: Column(
              children: [
                Text(
                  '$count',
                  style: text.headlineSmall?.copyWith(
                    color: color,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: SonderSpacing.xs),
                Text(
                  label,
                  style: text.labelSmall?.copyWith(color: SonderColors.gray500),
                  textAlign: TextAlign.center,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _RecentTile extends StatelessWidget {
  const new({required this.request, super.key});

  final PurchaseRequest request;

  @override
  Widget build(BuildContext context) {
    final r = request;
    return Column(
      children: [
        ListTile(
          contentPadding: EdgeInsets.zero,
          title: Text(
            r.title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
          subtitle: Text(
            '${r.folio} · ${formatRelative(r.createdAt)}',
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
              color: SonderColors.gray500,
            ),
          ),
          trailing: StatusBadge(status: r.status),
          onTap: () => context.push('/solicitudes/${r.id}'),
        ),
        const Divider(height: 1),
      ],
    );
  }
}

// ── Estado vacío ──────────────────────────────────────────────────────────────

class _EmptyHome extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return const Card(
      child: EmptyState(
        icon: Icons.add_shopping_cart,
        title: '¿Necesitas algo?',
        message: 'Crea una solicitud y te avisaremos de cada avance.',
      ),
    );
  }
}

// ── Skeleton de carga ─────────────────────────────────────────────────────────

class _HomeSkeleton extends StatefulWidget {
  const new({super.key});

  @override
  State<_HomeSkeleton> createState() => _HomeSkeletonState();
}

class _HomeSkeletonState extends State<_HomeSkeleton>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  Widget _box({double height = 16, double? width}) => AnimatedBuilder(
    animation: _ctrl,
    builder: (_, _) => Container(
      height: height,
      width: width,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(8),
        color: Color.lerp(
          SonderColors.gray100,
          SonderColors.gray200,
          _ctrl.value,
        ),
      ),
    ),
  );

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(child: _box(height: 72)),
            const SizedBox(width: SonderSpacing.sm),
            Expanded(child: _box(height: 72)),
            const SizedBox(width: SonderSpacing.sm),
            Expanded(child: _box(height: 72)),
          ],
        ),
        const SizedBox(height: SonderSpacing.xl),
        _box(height: 18, width: 90),
        const SizedBox(height: SonderSpacing.md),
        for (var i = 0; i < 5; i++) ...[
          _box(height: 60),
          const SizedBox(height: SonderSpacing.sm),
        ],
      ],
    );
  }
}
