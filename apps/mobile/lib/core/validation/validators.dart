import 'package:flutter/services.dart';

/// Spec 031: mismas reglas que la API y la web.
class Limits {
  static const email = 160;
  static const title = 160;
  static const itemDescription = 200;
  static const justification = 2000;
  static const maxQuantity = 9999999;
  static const maxUnitPrice = 99999999;
}

final _phone = RegExp(r'^[0-9]{10}$');
final _personName = RegExp(r"^[\p{L}][\p{L}\p{M}\s.'’-]*$", unicode: true);

/// Solo dígitos, máximo 10.
List<TextInputFormatter> phoneFormatters() => [
      FilteringTextInputFormatter.digitsOnly,
      LengthLimitingTextInputFormatter(10),
    ];

/// Solo números con un punto y como máximo `decimals` decimales.
/// La coma cuenta como punto decimal ("1,5" queda "1.5").
List<TextInputFormatter> moneyFormatters({int decimals = 2}) => [
      const _CommaAsDecimal(),
      FilteringTextInputFormatter.allow(RegExp('^\\d*\\.?\\d{0,$decimals}')),
    ];

String? phoneError(String? v) {
  final s = (v ?? '').trim();
  if (s.isEmpty) return null;
  return _phone.hasMatch(s) ? null : 'Escribe 10 dígitos.';
}

String? personNameError(String? v) {
  final s = (v ?? '').trim();
  if (s.isEmpty) return null;
  return _personName.hasMatch(s) ? null : 'Solo letras y espacios.';
}

/// Cantidad o monto > 0 y menor o igual a `max`. Vacío pasa si `required` es false.
String? amountError(String? v, {required double max, bool required = true}) {
  final s = (v ?? '').trim();
  if (s.isEmpty) return required ? 'Mayor a 0' : null;
  final n = double.tryParse(s);
  if (n == null || n <= 0) return 'Mayor a 0';
  if (n > max) return 'Máximo ${max.toStringAsFixed(0)}';
  return null;
}

/// Cambia la coma por punto para no perder el decimal.
class _CommaAsDecimal extends TextInputFormatter {
  const new();

  @override
  TextEditingValue formatEditUpdate(TextEditingValue oldValue, TextEditingValue newValue) =>
      newValue.copyWith(text: newValue.text.replaceAll(',', '.'));
}
