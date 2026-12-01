import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/router/app_router.dart';
import 'package:sonder_mobile/core/theme/sonder_theme.dart';

class SonderApp extends ConsumerWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return MaterialApp.router(
      title: 'Sonder',
      debugShowCheckedModeBanner: false,
      theme: SonderTheme.light(),
      routerConfig: ref.watch(routerProvider),
    );
  }
}
