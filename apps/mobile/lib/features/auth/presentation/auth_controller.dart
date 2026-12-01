import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sonder_mobile/features/auth/data/auth_repository.dart';
import 'package:sonder_mobile/features/auth/domain/session.dart';

final authControllerProvider = AsyncNotifierProvider<AuthController, Session?>(
  AuthController.new,
);

class AuthController extends AsyncNotifier<Session?> {
  AuthRepository get _repo => ref.read(authRepositoryProvider);

  @override
  Future<Session?> build() => _repo.restore();

  /// Lanza ApiException si falla; el estado solo cambia si tiene éxito.
  Future<void> login(String email, String password) async {
    final session = await _repo.login(email.trim().toLowerCase(), password);
    state = AsyncData(session);
  }

  Future<void> logout() async {
    final token = state.value?.token;
    state = const AsyncData(null);
    if (token != null) await _repo.logout(token);
  }

  void expire() {
    if (state.value != null) state = const AsyncData(null);
  }
}
