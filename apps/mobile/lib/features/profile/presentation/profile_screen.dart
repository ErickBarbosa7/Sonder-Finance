import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/network/api_client.dart';
import 'package:sonder_mobile/core/theme/sonder_colors.dart';
import 'package:sonder_mobile/core/widgets/confirm_dialog.dart';
import 'package:sonder_mobile/features/auth/presentation/auth_controller.dart';
import 'package:url_launcher/url_launcher.dart';

const _roleLabels = {
  'admin': 'Administrador',
  'buyer': 'Comprador',
  'requester': 'Solicitante',
};

class ProfileScreen extends ConsumerWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(authControllerProvider).value;
    if (session == null) return const SizedBox.shrink();
    final text = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(title: const Text('Perfil')),
      body: ListView(
        padding: const EdgeInsets.all(SonderSpacing.lg),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(SonderSpacing.lg),
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 28,
                    backgroundColor: SonderColors.primary600,
                    child: Text(
                      session.initials,
                      style: const TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                  const SizedBox(width: SonderSpacing.lg),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(session.name, style: text.titleMedium),
                        Text(
                          session.email,
                          style: text.bodyMedium?.copyWith(
                            color: SonderColors.gray500,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: SonderSpacing.lg),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.business_outlined),
                  title: const Text('Empresa'),
                  subtitle: Text(session.companyName ?? '—'),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.account_tree_outlined),
                  title: const Text('Departamento'),
                  subtitle: Text(session.departmentName ?? 'Sin departamento'),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.badge_outlined),
                  title: const Text('Rol'),
                  subtitle: Text(
                    session.roles.map((r) => _roleLabels[r] ?? r).join(', '),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: SonderSpacing.lg),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.privacy_tip_outlined),
                  title: const Text('Política de privacidad'),
                  trailing: const Icon(Icons.open_in_new, size: 18),
                  onTap: () => _openLink(context, '$landingUrl/privacidad'),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.delete_forever_outlined),
                  title: const Text('Eliminar mi cuenta'),
                  trailing: const Icon(Icons.open_in_new, size: 18),
                  onTap: () =>
                      _openLink(context, '$landingUrl/eliminar-cuenta'),
                ),
              ],
            ),
          ),
          const SizedBox(height: SonderSpacing.xl),
          OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
              foregroundColor: SonderColors.danger600,
            ),
            onPressed: () => _confirmLogout(context, ref),
            icon: const Icon(Icons.logout),
            label: const Text('Cerrar sesión'),
          ),
        ],
      ),
    );
  }

  Future<void> _confirmLogout(BuildContext context, WidgetRef ref) async {
    final ok = await showConfirmDialog(
      context,
      title: '¿Cerrar sesión?',
      message: 'Tendrás que volver a ingresar tu contraseña.',
      confirmLabel: 'Cerrar sesión',
    );
    if (ok) await ref.read(authControllerProvider.notifier).logout();
  }

  Future<void> _openLink(BuildContext context, String url) async {
    final uri = Uri.parse(url);
    final ok = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!ok && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('No se pudo abrir el enlace. Visita $url')),
      );
    }
  }
}
