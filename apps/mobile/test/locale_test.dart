import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/app.dart';

void main() {
  testWidgets('la app usa español de México en calendario y botones', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: SonderApp()));
    await tester.pump();
    final context = tester.element(find.byType(Navigator).first);
    expect(Localizations.localeOf(context), appLocale);
    expect(MaterialLocalizations.of(context).cancelButtonLabel, 'Cancelar');
  });
}
