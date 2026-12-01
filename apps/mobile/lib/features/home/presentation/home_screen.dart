import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/theme/sonder_colors.dart';
import 'package:sonder_mobile/core/widgets/empty_state.dart';
import 'package:sonder_mobile/core/widgets/sonder_logo.dart';
import 'package:sonder_mobile/features/auth/presentation/auth_controller.dart';

class HomeScreen extends ConsumerWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(authControllerProvider).value;
    final text = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(title: const SonderLogo()),
      body: ListView(
        padding: const EdgeInsets.all(SonderSpacing.lg),
        children: [
          Text('Hola, ${session?.firstName ?? ''}', style: text.headlineSmall),
          const SizedBox(height: SonderSpacing.xs),
          Text(
            [
              session?.companyName,
              session?.departmentName,
            ].whereType<String>().join(' · '),
            style: text.bodyMedium?.copyWith(color: SonderColors.gray500),
          ),
          const SizedBox(height: SonderSpacing.xl),
          const Card(
            child: EmptyState(
              icon: Icons.add_shopping_cart,
              title: '¿Necesitas algo?',
              message: 'Crea una solicitud y te avisaremos de cada avance.',
            ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => context.push('/solicitudes/nueva'),
        icon: const Icon(Icons.add),
        label: const Text('Nueva solicitud'),
      ),
    );
  }
}
