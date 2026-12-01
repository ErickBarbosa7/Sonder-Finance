import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/widgets/empty_state.dart';

/// Placeholder: se implementa en spec 002.
class RequestsScreen extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Mis solicitudes')),
      body: const EmptyState(
        icon: Icons.receipt_long_outlined,
        title: 'Aún no tienes solicitudes',
        message: 'Cuando pidas algo, aquí verás su avance.',
      ),
    );
  }
}
