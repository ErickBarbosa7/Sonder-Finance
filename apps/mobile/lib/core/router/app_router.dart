import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sonder_mobile/features/auth/presentation/auth_controller.dart';
import 'package:sonder_mobile/features/auth/presentation/change_password_screen.dart';
import 'package:sonder_mobile/features/auth/presentation/forgot_password_screen.dart';
import 'package:sonder_mobile/features/auth/presentation/login_screen.dart';
import 'package:sonder_mobile/features/auth/presentation/splash_screen.dart';
import 'package:sonder_mobile/features/home/presentation/home_screen.dart';
import 'package:sonder_mobile/features/notifications/presentation/notifications_screen.dart';
import 'package:sonder_mobile/features/profile/presentation/profile_screen.dart';
import 'package:sonder_mobile/features/requests/presentation/new_request_screen.dart';
import 'package:sonder_mobile/features/requests/presentation/request_detail_screen.dart';
import 'package:sonder_mobile/features/requests/presentation/requests_screen.dart';
import 'package:sonder_mobile/features/shell/app_shell.dart';

const _publicRoutes = {'/login', '/recuperar'};
const _changePasswordRoute = '/crear-contrasena';

final routerProvider = Provider<GoRouter>((ref) {
  final refresh = ValueNotifier<int>(0);
  ref
    ..listen(authControllerProvider, (_, _) => refresh.value++)
    ..onDispose(refresh.dispose);

  return GoRouter(
    initialLocation: '/splash',
    refreshListenable: refresh,
    redirect: (context, state) {
      final auth = ref.read(authControllerProvider);
      final loc = state.matchedLocation;
      if (auth.isLoading) return loc == '/splash' ? null : '/splash';
      final loggedIn = auth.value != null;
      if (!loggedIn) return _publicRoutes.contains(loc) ? null : '/login';
      // Spec 054 · CA-2: con contraseña temporal solo se puede crear la propia.
      final mustChange = auth.value!.mustChangePassword;
      if (mustChange) return loc == _changePasswordRoute ? null : _changePasswordRoute;
      if (_publicRoutes.contains(loc) || loc == '/splash' || loc == _changePasswordRoute) return '/inicio';
      return null;
    },
    routes: [
      GoRoute(path: '/splash', builder: (_, _) => const SplashScreen()),
      GoRoute(path: '/login', builder: (_, _) => const LoginScreen()),
      GoRoute(
        path: _changePasswordRoute,
        builder: (_, _) => const ChangePasswordScreen(),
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
      GoRoute(
        path: '/recuperar',
        builder: (_, _) => const ForgotPasswordScreen(),
      ),
      StatefulShellRoute.indexedStack(
        builder: (_, _, shell) => AppShell(shell: shell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/inicio', builder: (_, _) => const HomeScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/solicitudes',
                builder: (_, _) => const RequestsScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/notificaciones',
                builder: (_, _) => const NotificationsScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/perfil',
                builder: (_, _) => const ProfileScreen(),
              ),
            ],
          ),
        ],
      ),
    ],
  );
});
