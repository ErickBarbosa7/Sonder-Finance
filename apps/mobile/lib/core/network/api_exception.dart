import 'package:dio/dio.dart';

/// Error de API legible para el usuario (mensajes en español).
class ApiException implements Exception {
  const new(this.message, {this.fields = const {}, this.status});

  factory from(DioException e) {
    final status = e.response?.statusCode;
    if (e.response == null) {
      return const ApiException(
        'No hay conexión con el servidor. Revisa tu internet.',
      );
    }
    final body = e.response?.data;
    final map = body is Map<String, dynamic> ? body : <String, dynamic>{};
    final errors = (map['errors'] as Map<String, dynamic>? ?? {}).map(
      (k, v) => MapEntry(k, (v as List<dynamic>).first as String),
    );
    final message = errors.isNotEmpty
        ? errors.values.first
        : map['message'] as String? ?? 'Ocurrió un error inesperado.';
    return ApiException(message, fields: errors, status: status);
  }

  final String message;
  final Map<String, String> fields;
  final int? status;

  @override
  String toString() => message;
}
