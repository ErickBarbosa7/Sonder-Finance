import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/widgets/status_badge.dart';

void main() {
  testWidgets('StatusBadge shows Spanish label', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(home: StatusBadge(status: 'pending')),
    );
    expect(find.text('Pendiente'), findsOneWidget);
  });
}
