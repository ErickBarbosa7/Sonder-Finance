import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/router/app_router.dart';
import 'package:sonder_mobile/features/auth/domain/session.dart';
import 'package:sonder_mobile/features/auth/presentation/auth_controller.dart';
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

/// Guarda lo creado para que `mine()` lo devuelva, como haría la API.
class _FakeRepository extends RequestsRepository {
  new() : super(Dio());

  final created = <PurchaseRequest>[];

  @override
  Future<PurchaseRequest> create({
    required String title,
    required String priority,
    required DateTime neededBy,
    required List<RequestItem> items,
    String? justification,
  }) async {
    final r = _req(42);
    created.add(r);
    return r;
  }

  @override
  Future<List<PurchaseRequest>> mine({String? status}) async =>
      [...created];

  @override
  Future<PurchaseRequest> get(int id) async => _req(id);
}

class _FakeAuth extends AuthController {
  @override
  Future<Session?> build() async => const Session(
    token: 't',
    userId: 1,
    name: 'Ana Ruiz',
    email: 'a@test.mx',
    companyId: 1,
    roles: ['requester'],
  );
}

/// Spec 056: el flujo real (router con shell y redirecciones) no se desordena al enviar.
void main() {
  setUpAll(() => initializeDateFormatting('es_MX'));

  testWidgets('send from Inicio: one detail, Inicio refreshed, filter cleared', (t) async {
    final repo = _FakeRepository();
    final container = ProviderContainer(
      overrides: [
        authControllerProvider.overrideWith(_FakeAuth.new),
        requestsRepositoryProvider.overrideWithValue(repo),
      ],
    );
    addTearDown(container.dispose);
    await t.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: Consumer(
          builder: (context, ref, _) =>
              MaterialApp.router(routerConfig: ref.watch(routerProvider)),
        ),
      ),
    );
    await t.pumpAndSettle();
    final router = container.read(routerProvider);
    expect(router.state.matchedLocation, '/inicio');
    expect(find.textContaining('SOL-42'), findsNothing);

    // Un filtro activo escondería la solicitud nueva en la lista.
    container.read(requestsFilterProvider.notifier).set('rejected');

    unawaited(router.push('/solicitudes/nueva'));
    await t.pumpAndSettle();
    expect(find.byType(NewRequestScreen), findsOneWidget);

    await t.enterText(find.byType(TextFormField).first, 'Cemento');
    await t.tap(find.text('Continuar'));
    await t.pumpAndSettle();
    await t.tap(find.text('Enviar solicitud'));
    await t.pumpAndSettle();
    expect(find.text('Solicitud SOL-42 enviada'), findsOneWidget);

    await t.tap(find.text('Entendido'));
    await t.pumpAndSettle();

    expect(repo.created, hasLength(1));
    expect(router.state.matchedLocation, '/solicitudes/42');
    expect(find.byType(RequestDetailScreen), findsOneWidget);
    expect(find.byType(NewRequestScreen), findsNothing);
    expect(container.read(requestsFilterProvider), isNull);

    router.pop();
    await t.pumpAndSettle();
    expect(router.state.matchedLocation, '/inicio');
    expect(find.byType(RequestDetailScreen), findsNothing);
    // Inicio ya trae la solicitud nueva sin tirar para refrescar.
    expect(find.textContaining('SOL-42'), findsWidgets);
  });
}
