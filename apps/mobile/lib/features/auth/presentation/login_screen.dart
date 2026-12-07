import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/network/api_exception.dart';
import 'package:sonder_mobile/core/theme/sonder_colors.dart';
import 'package:sonder_mobile/core/validation/validators.dart';
import 'package:sonder_mobile/core/widgets/sonder_logo.dart';
import 'package:sonder_mobile/features/auth/presentation/auth_controller.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const new({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _obscure = true;
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      await ref
          .read(authControllerProvider.notifier)
          .login(_email.text, _password.text);
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(SonderSpacing.xl),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Form(
                key: _formKey,
                child: AutofillGroup(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const SonderLogo(size: 32),
                      const SizedBox(height: SonderSpacing.xxl),
                      Text('Inicia sesión', style: text.headlineSmall),
                      const SizedBox(height: SonderSpacing.xs),
                      Text(
                        'Pide lo que necesitas y sigue su avance.',
                        style: text.bodyMedium?.copyWith(
                          color: SonderColors.gray500,
                        ),
                      ),
                      const SizedBox(height: SonderSpacing.xl),
                      if (_error == null && ref.watch(sessionExpiredProvider)) ...[
                        const _ErrorBanner(message: sessionExpiredMessage),
                        const SizedBox(height: SonderSpacing.lg),
                      ],
                      if (_error != null) ...[
                        _ErrorBanner(message: _error!),
                        const SizedBox(height: SonderSpacing.lg),
                      ],
                      TextFormField(
                        controller: _email,
                        maxLength: Limits.email,
                        buildCounter: (_, {required currentLength, required isFocused, maxLength}) => null,
                        keyboardType: TextInputType.emailAddress,
                        textInputAction: TextInputAction.next,
                        autofillHints: const [AutofillHints.email],
                        decoration: const InputDecoration(
                          labelText: 'Correo electrónico',
                        ),
                        validator: (v) {
                          if (v == null || v.trim().isEmpty) {
                            return 'Escribe tu correo.';
                          }
                          if (!v.contains('@')) {
                            return 'Escribe un correo válido.';
                          }
                          return null;
                        },
                      ),
                      const SizedBox(height: SonderSpacing.lg),
                      TextFormField(
                        controller: _password,
                        obscureText: _obscure,
                        textInputAction: TextInputAction.done,
                        autofillHints: const [AutofillHints.password],
                        onFieldSubmitted: (_) => _submit(),
                        decoration: InputDecoration(
                          labelText: 'Contraseña',
                          suffixIcon: IconButton(
                            tooltip: _obscure
                                ? 'Mostrar contraseña'
                                : 'Ocultar contraseña',
                            icon: Icon(
                              _obscure
                                  ? Icons.visibility_outlined
                                  : Icons.visibility_off_outlined,
                            ),
                            onPressed: () =>
                                setState(() => _obscure = !_obscure),
                          ),
                        ),
                        validator: (v) => (v == null || v.isEmpty)
                            ? 'Escribe tu contraseña.'
                            : null,
                      ),
                      Align(
                        alignment: Alignment.centerRight,
                        child: TextButton(
                          onPressed: () => context.push('/recuperar'),
                          child: const Text('¿Olvidaste tu contraseña?'),
                        ),
                      ),
                      const SizedBox(height: SonderSpacing.sm),
                      FilledButton(
                        onPressed: _loading ? null : _submit,
                        child: _loading
                            ? const SizedBox.square(
                                dimension: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: Colors.white,
                                ),
                              )
                            : const Text('Iniciar sesión'),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _ErrorBanner extends StatelessWidget {
  const new({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(SonderSpacing.md),
        decoration: BoxDecoration(
          color: SonderColors.danger50,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Row(
          children: [
            const Icon(Icons.error_outline, color: SonderColors.danger600),
            const SizedBox(width: SonderSpacing.sm),
            Expanded(
              child: Text(
                message,
                style: const TextStyle(color: SonderColors.danger600),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
