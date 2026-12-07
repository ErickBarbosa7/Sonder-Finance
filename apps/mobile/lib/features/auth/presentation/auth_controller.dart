import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sonder_mobile/features/auth/data/auth_repository.dart';
import 'package:sonder_mobile/features/auth/domain/session.dart';

final authControllerProvider = AsyncNotifierProvider<AuthController, Session?>(
  AuthController.new,
);

/// Spec 051 · CA-10.
const sessionExpiredMessage = 'Tu sesión venció. Entra de nuevo.';

/// Verdadero cuando la sesión terminó porque la API respondió 401.
final sessionExpiredProvider = NotifierProvider<SessionExpiredNotifier, bool>(
  SessionExpiredNotifier.new,
);

class SessionExpiredNotifier extends Notifier<bool> {
  @override
  bool build() => false;

  bool get expired => state;

  set expired(bool value) => state = value;
}

class AuthController extends AsyncNotifier<Session?> {
  AuthRepository get _repo => ref.read(authRepositoryProvider);

  @override
  Future<Session?> build() => _repo.restore();

  /// Lanza ApiException si falla; el estado solo cambia si tiene éxito.
  Future<void> login(String email, String password) async {
    final session = await _repo.login(email.trim().toLowerCase(), password);
    ref.read(sessionExpiredProvider.notifier).expired = false;
    state = AsyncData(session);
  }

  /// Spec 054: crea la contraseña propia; lanza ApiException si la API la rechaza.
  Future<void> changePassword({
    required String current,
    required String password,
    required String confirmation,
  }) async {
    final token = state.value!.token;
    final session = await _repo.changePassword(
      token,
      current: current,
      password: password,
      confirmation: confirmation,
    );
    state = AsyncData(session);
  }

  Future<void> logout() async {
    final token = state.value?.token;
    state = const AsyncData(null);
    if (token != null) await _repo.logout(token);
  }

  void expire() {
    if (state.value == null) return;
    ref.read(sessionExpiredProvider.notifier).expired = true;
    state = const AsyncData(null);
  }
}
