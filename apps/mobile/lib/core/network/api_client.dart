import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// URL base. Emulador Android: 10.0.2.2. Sobrescribir con
/// --dart-define=API_URL=`http://IP:8000/api/v1`
const apiUrl = String.fromEnvironment(
  'API_URL',
  defaultValue: 'http://10.0.2.2:8000/api/v1',
);

final dioProvider = Provider<Dio>((ref) {
  return Dio(
    BaseOptions(
      baseUrl: apiUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 15),
      headers: {'Accept': 'application/json'},
    ),
  );
});

final FutureProvider<String> healthProvider = FutureProvider.autoDispose<String>((ref) async {
  final res = await ref.watch(dioProvider).get<Map<String, dynamic>>('/health');
  return res.data?['status'] as String? ?? 'unknown';
});
