import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sonder_mobile/features/auth/presentation/auth_controller.dart';

/// URL base. Emulador Android: 10.0.2.2. Sobrescribir con
/// --dart-define=API_URL=`http://IP:8000/api/v1`
const apiUrl = String.fromEnvironment(
  'API_URL',
  defaultValue: 'http://10.0.2.2:8000/api/v1',
);

/// Sitio público con la política de privacidad y la solicitud de baja.
/// Sobrescribir con --dart-define=LANDING_URL=https://tu-sitio
const landingUrl = String.fromEnvironment(
  'LANDING_URL',
  defaultValue: 'https://sonder-live.netlify.app',
);

BaseOptions _options() => BaseOptions(
  baseUrl: apiUrl,
  connectTimeout: const Duration(seconds: 10),
  receiveTimeout: const Duration(seconds: 15),
  headers: {'Accept': 'application/json'},
);

/// Dio sin sesión (login, recuperación).
final rawDioProvider = Provider<Dio>((ref) => Dio(_options()));

/// Dio autenticado: agrega token y empresa; ante 401 cierra sesión.
final dioProvider = Provider<Dio>((ref) {
  final dio = Dio(_options());
  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) {
        final session = ref.read(authControllerProvider).value;
        if (session != null) {
          options.headers['Authorization'] = 'Bearer ${session.token}';
          if (session.companyId != null) {
            options.headers['X-Company-Id'] = '${session.companyId}';
          }
        }
        handler.next(options);
      },
      onError: (e, handler) {
        if (e.response?.statusCode == 401) {
          ref.read(authControllerProvider.notifier).expire();
        }
        handler.next(e);
      },
    ),
  );
  return dio;
});

final FutureProvider<String> healthProvider =
    FutureProvider.autoDispose<String>((ref) async {
      final res = await ref
          .watch(rawDioProvider)
          .get<Map<String, dynamic>>('/health');
      return res.data?['status'] as String? ?? 'unknown';
    });
