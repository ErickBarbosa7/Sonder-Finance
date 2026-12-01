import 'package:material_ui/material_ui.dart';

/// Tokens de color de Sonder (docs/04-ux-ui.md, design/design.md).
abstract final class SonderColors {
  static const navy900 = Color(0xFF0B1B3A);
  static const primary50 = Color(0xFFEFF6FF);
  static const primary600 = Color(0xFF2563EB);
  static const primary700 = Color(0xFF1D4ED8);
  static const gray50 = Color(0xFFF8FAFC);
  static const gray100 = Color(0xFFF1F5F9);
  static const gray200 = Color(0xFFE2E8F0);
  static const gray500 = Color(0xFF64748B);
  static const gray900 = Color(0xFF0F172A);
  static const success50 = Color(0xFFF0FDF4);
  static const success600 = Color(0xFF16A34A);
  static const warning50 = Color(0xFFFFFBEB);
  static const warning500 = Color(0xFFF59E0B);
  static const warning800 = Color(0xFF92400E);
  static const danger50 = Color(0xFFFEF2F2);
  static const danger600 = Color(0xFFDC2626);
}

/// Espaciado en escala de 4.
abstract final class SonderSpacing {
  static const xs = 4.0;
  static const sm = 8.0;
  static const md = 12.0;
  static const lg = 16.0;
  static const xl = 24.0;
  static const xxl = 32.0;
}
