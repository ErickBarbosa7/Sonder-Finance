import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/theme/sonder_colors.dart';

class SonderLogo extends StatelessWidget {
  const new({super.key, this.size = 24, this.color});

  final double size;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: 'Sonder',
      child: Text.rich(
        TextSpan(
          text: 'sonder',
          style: TextStyle(
            fontSize: size,
            fontWeight: FontWeight.w700,
            letterSpacing: -0.5,
            color: color ?? SonderColors.navy900,
          ),
          children: const [
            TextSpan(
              text: '.',
              style: TextStyle(color: SonderColors.primary600),
            ),
          ],
        ),
      ),
    );
  }
}
