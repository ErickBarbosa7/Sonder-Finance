import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sonder_mobile/core/network/api_client.dart';
import 'package:sonder_mobile/core/network/api_exception.dart';
import 'package:sonder_mobile/features/requests/domain/purchase_request.dart';

final requestsRepositoryProvider = Provider<RequestsRepository>(
  (ref) => RequestsRepository(ref.watch(dioProvider)),
);

class RequestsRepository {
  new(this._dio);

  final Dio _dio;

  Future<List<PurchaseRequest>> mine({String? status}) => _guard(() async {
    final res = await _dio.get<Map<String, dynamic>>(
      '/purchase-requests',
      queryParameters: {'mine': 1, 'per_page': 50, 'status': ?status},
    );
    return (res.data!['data'] as List<dynamic>)
        .map((e) => PurchaseRequest.fromJson(e as Map<String, dynamic>))
        .toList();
  });

  Future<PurchaseRequest> get(int id) => _guard(() async {
    final res = await _dio.get<Map<String, dynamic>>('/purchase-requests/$id');
    return PurchaseRequest.fromJson(res.data!['data'] as Map<String, dynamic>);
  });

  Future<PurchaseRequest> create({
    required String title,
    required String priority,
    required DateTime neededBy,
    required List<RequestItem> items,
    String? justification,
  }) => _guard(() async {
    final res = await _dio.post<Map<String, dynamic>>(
      '/purchase-requests',
      data: {
        'title': title,
        'priority': priority,
        'needed_by': neededBy.toIso8601String().substring(0, 10),
        'justification': ?justification,
        'items': items.map((i) => i.toJson()).toList(),
      },
    );
    return PurchaseRequest.fromJson(res.data!['data'] as Map<String, dynamic>);
  });

  Future<PurchaseRequest> cancel(int id) => _guard(() async {
    final res = await _dio.post<Map<String, dynamic>>(
      '/purchase-requests/$id/cancel',
    );
    return PurchaseRequest.fromJson(res.data!['data'] as Map<String, dynamic>);
  });

  Future<T> _guard<T>(Future<T> Function() run) async {
    try {
      return await run();
    } on DioException catch (e) {
      throw ApiException.from(e);
    }
  }
}

/// Filtro de estado de "Mis solicitudes" (null = todas).
final requestsFilterProvider = NotifierProvider<RequestsFilter, String?>(
  RequestsFilter.new,
);

class RequestsFilter extends Notifier<String?> {
  @override
  String? build() => null;

  // Riverpod Notifier exposes state via a setter-like method.
  // ignore: use_setters_to_change_properties
  void set(String? value) => state = value;
}

final FutureProvider<List<PurchaseRequest>> myRequestsProvider =
    FutureProvider.autoDispose<List<PurchaseRequest>>(
      (ref) => ref
          .watch(requestsRepositoryProvider)
          .mine(status: ref.watch(requestsFilterProvider)),
    );

/// Todas las solicitudes del usuario sin filtro de estado — usado por el home dashboard.
final FutureProvider<List<PurchaseRequest>> allMyRequestsProvider =
    FutureProvider.autoDispose<List<PurchaseRequest>>(
      (ref) => ref.watch(requestsRepositoryProvider).mine(),
    );

final requestDetailProvider = FutureProvider.autoDispose
    .family<PurchaseRequest, int>(
      (ref, id) => ref.watch(requestsRepositoryProvider).get(id),
    );
