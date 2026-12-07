import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/features/requests/data/requests_repository.dart';
import 'package:sonder_mobile/features/requests/domain/purchase_request.dart';
import 'package:sonder_mobile/features/requests/presentation/new_request_screen.dart';
import 'package:sonder_mobile/features/requests/presentation/request_detail_screen.dart';

PurchaseRequest _req(int id) => PurchaseRequest(
  id: id,
  folio: 'SOL-$id',
  title: 'Cemento',
  priority: 'normal',
  status: 'pending',
  neededBy: DateTime(2026, 12, 20),
  totalEstimated: 0,
  createdAt: DateTime(2026, 12),
);

class _FakeRepository extends RequestsRepository {
  new() : super(Dio());

  int creates = 0;

  @override
  Future<PurchaseRequest> create({
    required String title,
    required String priority,
    required DateTime neededBy,
    required List<RequestItem> items,
    String? justification,
  }) async {
    creates++;
    return _req(42);
  }

  @override
  Future<PurchaseRequest> get(int id) async => _req(id);
}

/// Spec 056: el flujo "nueva solicitud" termina en el detalle sin saltos ni duplicados.
void main() {
  setUpAll(() => initializeDateFormatting('es_MX'));

  late _FakeRepository repo;
  late GoRouter router;

  Future<void> pumpApp(WidgetTester t) async {
    repo = _FakeRepository();
    router = GoRouter(
      initialLocation: '/solicitudes',
      routes: [
        GoRoute(
          path: '/solicitudes',
          builder: (context, _) => Scaffold(
            appBar: AppBar(title: const Text('Mis solicitudes')),
            floatingActionButton: FloatingActionButton(
              onPressed: () => context.push('/solicitudes/nueva'),
              child: const Icon(Icons.add),
            ),
          ),
        ),
        GoRoute(
          path: '/solicitudes/nueva',
          builder: (_, _) => const NewRequestScreen(),
        ),
        GoRoute(
          path: '/solicitudes/:id',
          builder: (_, state) =>
              RequestDetailScreen(id: int.parse(state.pathParameters['id']!)),
        ),
      ],
    );
    await t.pumpWidget(
      ProviderScope(
        overrides: [requestsRepositoryProvider.overrideWithValue(repo)],
        child: MaterialApp.router(routerConfig: router),
      ),
    );
    await t.pumpAndSettle();
  }

  Future<void> fillAndSend(WidgetTester t) async {
    await t.tap(find.byType(FloatingActionButton));
    await t.pumpAndSettle();
    await t.enterText(find.byType(TextFormField).first, 'Cemento');
    await t.tap(find.text('Continuar'));
    await t.pumpAndSettle();
    await t.tap(find.text('Enviar solicitud'));
    await t.pumpAndSettle();
  }

  testWidgets('sending shows the confirmation and lands on the detail once', (t) async {
    await pumpApp(t);
    await fillAndSend(t);

    expect(find.text('Solicitud SOL-42 enviada'), findsOneWidget);
    expect(repo.creates, 1);

    await t.tap(find.text('Entendido'));
    await t.pumpAndSettle();

    expect(find.text('Solicitud SOL-42 enviada'), findsNothing);
    expect(find.text('SOL-42'), findsWidgets);
    expect(router.state.matchedLocation, '/solicitudes/42');
    expect(find.byType(RequestDetailScreen), findsOneWidget);
    expect(find.byType(NewRequestScreen), findsNothing);
  });

  testWidgets('back from the detail returns to the list, not to the form', (t) async {
    await pumpApp(t);
    await fillAndSend(t);
    await t.tap(find.text('Entendido'));
    await t.pumpAndSettle();

    router.pop();
    await t.pumpAndSettle();

    expect(router.state.matchedLocation, '/solicitudes');
    expect(find.byType(NewRequestScreen), findsNothing);
    expect(find.text('Mis solicitudes'), findsOneWidget);
  });

  testWidgets('dismissing the dialog by tapping outside also lands on the detail', (t) async {
    await pumpApp(t);
    await fillAndSend(t);

    await t.tapAt(const Offset(5, 5));
    await t.pumpAndSettle();

    expect(router.state.matchedLocation, '/solicitudes/42');
    expect(find.byType(NewRequestScreen), findsNothing);
  });

  testWidgets('system back during the dialog does not create a second request', (t) async {
    await pumpApp(t);
    await fillAndSend(t);

    await t.binding.handlePopRoute();
    await t.pumpAndSettle();

    expect(repo.creates, 1);
    expect(router.state.matchedLocation, '/solicitudes/42');
  });
}
