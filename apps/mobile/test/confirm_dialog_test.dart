import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/theme/sonder_theme.dart';
import 'package:sonder_mobile/core/widgets/confirm_dialog.dart';

void main() {
  Future<bool?> open(WidgetTester tester) async {
    bool? result;
    await tester.pumpWidget(
      MaterialApp(
        theme: SonderTheme.light(),
        home: Builder(
          builder: (context) => TextButton(
            onPressed: () async => result = await showConfirmDialog(
              context,
              title: '¿Cerrar sesión?',
              message: 'Tendrás que volver a ingresar tu contraseña.',
              confirmLabel: 'Cerrar sesión',
            ),
            child: const Text('abrir'),
          ),
        ),
      ),
    );
    await tester.tap(find.text('abrir'));
    await tester.pumpAndSettle();
    return result;
  }

  testWidgets('both buttons have the same width and are aligned', (
    tester,
  ) async {
    await open(tester);
    final cancel = tester.getRect(find.byKey(const Key('confirm-cancel')));
    final ok = tester.getRect(find.byKey(const Key('confirm-ok')));
    expect(cancel.width, ok.width);
    expect(cancel.top, ok.top);
    expect(cancel.height, ok.height);
  });

  testWidgets('returns true on confirm and false on cancel', (tester) async {
    bool? result;
    await tester.pumpWidget(
      MaterialApp(
        theme: SonderTheme.light(),
        home: Builder(
          builder: (context) => TextButton(
            onPressed: () async => result = await showConfirmDialog(
              context,
              title: 't',
              message: 'm',
              confirmLabel: 'Sí',
            ),
            child: const Text('abrir'),
          ),
        ),
      ),
    );
    await tester.tap(find.text('abrir'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Sí'));
    await tester.pumpAndSettle();
    expect(result, isTrue);

    await tester.tap(find.text('abrir'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Cancelar'));
    await tester.pumpAndSettle();
    expect(result, isFalse);
  });
}
