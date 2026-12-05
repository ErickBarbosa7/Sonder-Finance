import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/network/api_exception.dart';
import 'package:sonder_mobile/core/theme/sonder_colors.dart';
import 'package:sonder_mobile/core/validation/validators.dart';
import 'package:sonder_mobile/features/auth/data/auth_repository.dart';

class ForgotPasswordScreen extends ConsumerStatefulWidget {
  const new({super.key});

  @override
  ConsumerState<ForgotPasswordScreen> createState() =>
      _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends ConsumerState<ForgotPasswordScreen> {
  final _email = TextEditingController();
  bool _loading = false;
  String? _sent;
  String? _error;

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_email.text.contains('@')) {
      setState(() => _error = 'Escribe un correo válido.');
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final msg = await ref
          .read(authRepositoryProvider)
          .forgotPassword(_email.text.trim());
      setState(() => _sent = msg);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Scaffold(
      appBar: AppBar(),
      body: ListView(
        padding: const EdgeInsets.all(SonderSpacing.xl),
        children: [
          Text('Recupera tu acceso', style: text.headlineSmall),
          const SizedBox(height: SonderSpacing.xs),
          Text(
            'Te enviaremos un enlace para crear una nueva contraseña.',
            style: text.bodyMedium?.copyWith(color: SonderColors.gray500),
          ),
          const SizedBox(height: SonderSpacing.xl),
          if (_sent != null)
            Container(
              padding: const EdgeInsets.all(SonderSpacing.lg),
              decoration: BoxDecoration(
                color: SonderColors.success50,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(_sent!),
            )
          else ...[
            TextField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              autofillHints: const [AutofillHints.email],
              maxLength: Limits.email,
              buildCounter: (_, {required currentLength, required isFocused, maxLength}) => null,
              onSubmitted: (_) => _submit(),
              decoration: InputDecoration(
                labelText: 'Correo electrónico',
                errorText: _error,
              ),
            ),
            const SizedBox(height: SonderSpacing.xl),
            FilledButton(
              onPressed: _loading ? null : _submit,
              child: Text(_loading ? 'Enviando…' : 'Enviar enlace'),
            ),
          ],
        ],
      ),
    );
  }
}
