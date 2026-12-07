import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:sonder_mobile/core/network/api_client.dart';
import 'package:sonder_mobile/core/network/api_exception.dart';
import 'package:sonder_mobile/features/auth/domain/session.dart';

const _tokenKey = 'sonder.token';

final secureStorageProvider = Provider<FlutterSecureStorage>(
  (ref) => const FlutterSecureStorage(),
);

final authRepositoryProvider = Provider<AuthRepository>(
  (ref) => AuthRepository(
    ref.watch(rawDioProvider),
    ref.watch(secureStorageProvider),
  ),
);

class AuthRepository {
  new(this._dio, this._storage);

  final Dio _dio;
  final FlutterSecureStorage _storage;

  Future<Session> login(String email, String password) async {
    try {
      final res = await _dio.post<Map<String, dynamic>>(
        '/auth/login',
        data: {
          'email': email,
          'password': password,
          'client': 'mobile',
          'device_name': 'sonder-mobile',
        },
      );
      final token = res.data!['token'] as String;
      await _storage.write(key: _tokenKey, value: token);
      return Session.fromMe(token, res.data!['user'] as Map<String, dynamic>);
    } on DioException catch (e) {
      throw ApiException.from(e);
    }
  }

  /// Restaura la sesión guardada. Devuelve null si no hay o expiró.
  Future<Session?> restore() async {
    final token = await _storage.read(key: _tokenKey);
    if (token == null) return null;
    try {
      final res = await _dio.get<Map<String, dynamic>>(
        '/auth/me',
        options: Options(headers: {'Authorization': 'Bearer $token'}),
      );
      return Session.fromMe(token, res.data!['data'] as Map<String, dynamic>);
    } on DioException catch (e) {
      if (e.response?.statusCode == 401) await _storage.delete(key: _tokenKey);
      return null;
    }
  }

  /// Spec 054 · CA-3: reemplaza la contraseña temporal y devuelve la sesión ya sin el aviso.
  Future<Session> changePassword(
    String token, {
    required String current,
    required String password,
    required String confirmation,
  }) async {
    try {
      final res = await _dio.post<Map<String, dynamic>>(
        '/auth/change-password',
        data: {
          'current_password': current,
          'password': password,
          'password_confirmation': confirmation,
        },
        options: Options(headers: {'Authorization': 'Bearer $token'}),
      );
      return Session.fromMe(token, res.data!['user'] as Map<String, dynamic>);
    } on DioException catch (e) {
      throw ApiException.from(e);
    }
  }

  Future<String> forgotPassword(String email) async {
    try {
      final res = await _dio.post<Map<String, dynamic>>(
        '/auth/forgot-password',
        data: {'email': email},
      );
      return res.data!['message'] as String;
    } on DioException catch (e) {
      throw ApiException.from(e);
    }
  }

  Future<void> logout(String token) async {
    try {
      await _dio.post<void>(
        '/auth/logout',
        options: Options(headers: {'Authorization': 'Bearer $token'}),
      );
    } on DioException {
      // Cerrar sesión localmente aunque falle la red.
    } finally {
      await _storage.delete(key: _tokenKey);
    }
  }
}
