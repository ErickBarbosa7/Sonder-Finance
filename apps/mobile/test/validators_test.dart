import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sonder_mobile/core/validation/validators.dart';

String apply(List<TextInputFormatter> f, String input) {
  var text = input;
  var v = TextEditingValue.empty;
  for (final fmt in f) {
    v = fmt.formatEditUpdate(
      TextEditingValue.empty,
      TextEditingValue(text: text, selection: TextSelection.collapsed(offset: text.length)),
    );
    text = v.text;
  }
  return text;
}

void main() {
  group('spec 031 validators', () {
    test('phone formatter keeps only 10 digits (CA-1)', () {
      expect(apply(phoneFormatters(), '477-123 4567abc99'), '4771234567');
    });
    test('phoneError needs exactly 10 digits', () {
      expect(phoneError('4771234567'), isNull);
      expect(phoneError(''), isNull);
      expect(phoneError('477123'), 'Escribe 10 dígitos.');
      expect(phoneError('477123456a'), 'Escribe 10 dígitos.');
    });
    test('personNameError rejects digits (CA-3)', () {
      expect(personNameError('María José'), isNull);
      expect(personNameError("D'Angelo"), isNull);
      expect(personNameError('Ana 2'), 'Solo letras y espacios.');
    });
    test('money formatter allows 2 decimals (CA-5)', () {
      expect(apply(moneyFormatters(), '12.345'), '12.34');
      expect(apply(moneyFormatters(), '1,5'), '1.5');
      expect(apply(moneyFormatters(decimals: 3), '2,125'), '2.125');
    });
    test('amountError enforces > 0 and the cap', () {
      expect(amountError('10.5', max: 100), isNull);
      expect(amountError('0', max: 100), 'Mayor a 0');
      expect(amountError('101', max: 100), 'Máximo 100');
      expect(amountError('', max: 100, required: false), isNull);
      expect(amountError('', max: 100), 'Mayor a 0');
    });
    test('newPasswordError follows the API policy (spec 054 · CA-4)', () {
      expect(newPasswordError('abc123'), 'Mínimo 8 caracteres.');
      expect(newPasswordError('abcdefgh'), 'Usa letras y números.');
      expect(newPasswordError('12345678'), 'Usa letras y números.');
      expect(newPasswordError('Clave1234'), isNull);
    });
  });
}
