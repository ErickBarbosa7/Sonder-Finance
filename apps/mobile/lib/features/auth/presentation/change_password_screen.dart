import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/network/api_exception.dart';
import 'package:sonder_mobile/core/theme/sonder_colors.dart';
import 'package:sonder_mobile/core/validation/validators.dart';
import 'package:sonder_mobile/features/auth/presentation/auth_controller.dart';

/// Spec 054: quien entró con la contraseña temporal del admin crea la suya.
class ChangePasswordScreen extends ConsumerStatefulWidget {
  const new({super.key});

  @override
  ConsumerState<ChangePasswordScreen> createState() =>
      _ChangePasswordScreenState();
}

class _ChangePasswordScreenState extends ConsumerState<ChangePasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  final _current = TextEditingController();
  final _password = TextEditingController();
  final _confirmation = TextEditingController();
  bool _obscure = true;
  bool _loading = false;
  Map<String, String> _serverErrors = {};
  String? _error;

  @override
  void dispose() {
    _current.dispose();
    _password.dispose();
    _confirmation.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    FocusScope.of(context).unfocus();
    setState(() {
      _serverErrors = {};
      _error = null;
    });
    if (!_formKey.currentState!.validate()) return;
    setState(() => _loading = true);
    try {
      await ref
          .read(authControllerProvider.notifier)
          .changePassword(
            current: _current.text,
            password: _password.text,
            confirmation: _confirmation.text,
          );
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _serverErrors = e.fields;
        if (e.fields.isEmpty) _error = e.message;
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Widget _toggle() => IconButton(
    tooltip: _obscure ? 'Mostrar contraseñas' : 'Ocultar contraseñas',
    icon: Icon(
      _obscure ? Icons.visibility_outlined : Icons.visibility_off_outlined,
    ),
    onPressed: () => setState(() => _obscure = !_obscure),
  );

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: false,
        actions: [
          TextButton(
            onPressed: _loading
                ? null
                : () => ref.read(authControllerProvider.notifier).logout(),
            child: const Text('Cerrar sesión'),
          ),
        ],
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(SonderSpacing.xl),
          children: [
            Text('Crea tu contraseña', style: text.headlineSmall),
            const SizedBox(height: SonderSpacing.xs),
            Text(
              'Tu administrador te dio una contraseña temporal. Crea la tuya para continuar.',
              style: text.bodyMedium?.copyWith(color: SonderColors.gray500),
            ),
            const SizedBox(height: SonderSpacing.xl),
            Form(
              key: _formKey,
              child: Column(
                children: [
                  if (_error != null) ...[
                    Text(
                      _error!,
                      style: const TextStyle(color: SonderColors.danger600),
                    ),
                    const SizedBox(height: SonderSpacing.lg),
                  ],
                  TextFormField(
                    controller: _current,
                    obscureText: _obscure,
                    textInputAction: TextInputAction.next,
                    decoration: InputDecoration(
                      labelText: 'Contraseña temporal',
                      suffixIcon: _toggle(),
                      errorText: _serverErrors['current_password'],
                    ),
                    validator: (v) => (v == null || v.isEmpty)
                        ? 'Escribe la contraseña temporal.'
                        : null,
                  ),
                  const SizedBox(height: SonderSpacing.lg),
                  TextFormField(
                    controller: _password,
                    obscureText: _obscure,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [AutofillHints.newPassword],
                    decoration: InputDecoration(
                      labelText: 'Contraseña nueva',
                      helperText:
                          'Mínimo ${Limits.passwordMin} caracteres, con letras y números.',
                      errorText: _serverErrors['password'],
                    ),
                    validator: (v) {
                      final policy = newPasswordError(v);
                      if (policy != null) return policy;
                      return v == _current.text
                          ? 'Debe ser distinta de la temporal.'
                          : null;
                    },
                  ),
                  const SizedBox(height: SonderSpacing.lg),
                  TextFormField(
                    controller: _confirmation,
                    obscureText: _obscure,
                    textInputAction: TextInputAction.done,
                    onFieldSubmitted: (_) => _submit(),
                    decoration: const InputDecoration(
                      labelText: 'Confirma la contraseña nueva',
                    ),
                    validator: (v) =>
                        v == _password.text ? null : 'No coincide.',
                  ),
                  const SizedBox(height: SonderSpacing.xl),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: _loading ? null : _submit,
                      child: Text(
                        _loading ? 'Guardando…' : 'Guardar contraseña',
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
