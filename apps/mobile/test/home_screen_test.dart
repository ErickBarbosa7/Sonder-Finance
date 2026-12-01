import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sonder_mobile/features/home/presentation/home_screen.dart';
import 'package:sonder_mobile/features/requests/data/requests_repository.dart';
import 'package:sonder_mobile/features/requests/domain/purchase_request.dart';

PurchaseRequest _req(int id, String status) => PurchaseRequest(
  id: id,
  folio: 'SOL-$id',
  title: 'Solicitud $id',
  priority: 'normal',
  status: status,
  neededBy: DateTime(2026, 12, 20),
  totalEstimated: 100,
  createdAt: DateTime(2026, 12, 1),
);

Future<void> _pump(WidgetTester t, List<PurchaseRequest> items) async {
  await t.pumpWidget(
    ProviderScope(
      overrides: [allMyRequestsProvider.overrideWith((ref) async => items)],
      child: const MaterialApp(home: HomeScreen()),
    ),
  );
  await t.pumpAndSettle();
}

void main() {
  testWidgets('CA-1 shows pending, approved and rejected counters', (t) async {
    await _pump(t, [
      _req(1, 'pending'),
      _req(2, 'changes_requested'),
      _req(3, 'approved'),
      _req(4, 'rejected'),
    ]);
    expect(find.text('Pendientes'), findsOneWidget);
    expect(find.text('Aprobadas'), findsOneWidget);
    expect(find.text('Rechazadas'), findsOneWidget);
    expect(find.text('2'), findsOneWidget);
  });

  testWidgets('CA-2 lists only the 5 most recent requests', (t) async {
    await _pump(t, [for (var i = 1; i <= 8; i++) _req(i, 'pending')]);
    expect(find.textContaining('SOL-'), findsNWidgets(5));
  });

  testWidgets('CA-3 empty state offers a new request', (t) async {
    await _pump(t, []);
    expect(find.text('Nueva solicitud'), findsWidgets);
    expect(find.text('Pendientes'), findsNothing);
  });
}
