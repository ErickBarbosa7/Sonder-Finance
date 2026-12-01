import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/network/api_client.dart';
import 'package:sonder_mobile/core/theme/sonder_colors.dart';
import 'package:sonder_mobile/core/widgets/status_badge.dart';

/// Pantalla temporal (spec 000): conexión con API y componentes base.
class HomeScreen extends ConsumerWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final health = ref.watch(healthProvider);
    final text = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(
        title: Text.rich(
          TextSpan(
            text: 'sonder',
            style: text.titleLarge?.copyWith(fontWeight: FontWeight.w700),
            children: const [
              TextSpan(
                text: '.',
                style: TextStyle(color: SonderColors.primary600),
              ),
            ],
          ),
        ),
      ),
      body: RefreshIndicator(
        onRefresh: () => ref.refresh(healthProvider.future),
        child: ListView(
          padding: const EdgeInsets.all(SonderSpacing.lg),
          children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.all(SonderSpacing.lg),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Conexión con la API', style: text.titleMedium),
                    const SizedBox(height: SonderSpacing.md),
                    health.when(
                      loading: () => const LinearProgressIndicator(),
                      error: (_, _) => Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'No pudimos conectar con la API.',
                            style: TextStyle(color: SonderColors.danger600),
                          ),
                          const SizedBox(height: SonderSpacing.sm),
                          OutlinedButton(
                            onPressed: () => ref.invalidate(healthProvider),
                            child: const Text('Reintentar'),
                          ),
                        ],
                      ),
                      data: (status) => Text('API en línea · estado: $status'),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: SonderSpacing.lg),
            const Wrap(
              spacing: SonderSpacing.sm,
              runSpacing: SonderSpacing.sm,
              children: [
                StatusBadge(status: 'pending'),
                StatusBadge(status: 'approved'),
                StatusBadge(status: 'in_sourcing'),
                StatusBadge(status: 'rejected'),
                StatusBadge(status: 'completed'),
              ],
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () {},
        icon: const Icon(Icons.add),
        label: const Text('Nueva solicitud'),
      ),
    );
  }
}
