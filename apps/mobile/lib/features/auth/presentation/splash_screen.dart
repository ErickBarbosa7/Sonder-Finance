import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/widgets/sonder_logo.dart';

class SplashScreen extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return const Scaffold(body: Center(child: SonderLogo(size: 36)));
  }
}
