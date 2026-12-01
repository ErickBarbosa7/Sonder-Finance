import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/widgets/empty_state.dart';

/// Placeholder: se implementa en spec 007.
class NotificationsScreen extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Avisos')),
      body: const EmptyState(
        icon: Icons.notifications_none,
        title: 'Todo al día',
        message: 'Te avisaremos cuando tus solicitudes cambien de estado.',
      ),
    );
  }
}
