import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/theme/app_theme.dart';
import '../../registro/domain/registro_models.dart';
import '../../registro/presentation/registro_page.dart';
import 'auth_controller.dart';

class LoginPage extends ConsumerStatefulWidget {
  const LoginPage({super.key});
  @override
  ConsumerState<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends ConsumerState<LoginPage> {
  final _correo = TextEditingController();
  final _pass = TextEditingController();
  bool _verPass = false;
  String? _avisoExito;
  bool _correoPrecargado = false;

  @override
  void initState() {
    super.initState();
    final saved = ref.read(authControllerProvider).correoGuardado;
    if (saved.isNotEmpty) {
      _correo.text = saved;
      _correoPrecargado = true;
    }
  }

  @override
  void dispose() {
    _correo.dispose();
    _pass.dispose();
    super.dispose();
  }

  Future<void> _irARegistro() async {
    final res = await Navigator.of(context).push<RegistroResultado>(
      MaterialPageRoute(builder: (_) => const RegistroPage()),
    );
    if (res != null && mounted) {
      setState(() {
        if (res.correo != null && res.correo!.isNotEmpty) {
          _correo.text = res.correo!;
        }
        _pass.clear();
        final cta = (res.numeroCuenta != null && res.numeroCuenta!.isNotEmpty)
            ? ' (No. Cuenta: ${res.numeroCuenta})'
            : '';
        _avisoExito = 'Cuenta creada exitosamente$cta. Ahora inicia sesión.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(authControllerProvider);
    final cargando = state.fase == AuthFase.cargando;

    if (!_correoPrecargado &&
        _correo.text.isEmpty &&
        state.correoGuardado.isNotEmpty) {
      _correo.text = state.correoGuardado;
      _correoPrecargado = true;
    }

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Align(
                        alignment: Alignment.centerLeft,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 10, vertical: 5),
                          decoration: BoxDecoration(
                            color: AppColors.primarySoft,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: const Text(
                            'GESTOPAGO · PASO 1 DE 2',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: AppColors.primary,
                              letterSpacing: 0.4,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      const Text(
                        'Iniciar sesión',
                        style: TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.w700,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 4),
                      const Text(
                        'Ingresa tus credenciales para recibir tu código de verificación por correo.',
                        style: TextStyle(
                          fontSize: 13.5,
                          color: AppColors.textSecondary,
                        ),
                      ),
                      if (_avisoExito != null) ...[
                        const SizedBox(height: 16),
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AppColors.successSoft,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                                color:
                                    AppColors.success.withValues(alpha: 0.4)),
                          ),
                          child: Row(
                            children: [
                              const Icon(Icons.check_circle_outline,
                                  color: AppColors.success, size: 20),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  _avisoExito!,
                                  style: const TextStyle(
                                    color: AppColors.success,
                                    fontSize: 13,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                      if (state.mensaje != null) ...[
                        const SizedBox(height: 16),
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AppColors.errorSoft,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                                color: AppColors.error.withValues(alpha: 0.4)),
                          ),
                          child: Row(
                            children: [
                              const Icon(Icons.error_outline,
                                  color: AppColors.error, size: 20),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  state.mensaje!,
                                  style: const TextStyle(
                                    color: AppColors.error,
                                    fontSize: 13,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                      const SizedBox(height: 20),
                      TextField(
                        controller: _correo,
                        keyboardType: TextInputType.emailAddress,
                        textInputAction: TextInputAction.next,
                        decoration: const InputDecoration(
                          labelText: 'Correo electrónico',
                          hintText: 'usuario@ejemplo.com',
                          prefixIcon: Icon(Icons.email_outlined),
                        ),
                      ),
                      const SizedBox(height: 14),
                      TextField(
                        controller: _pass,
                        obscureText: !_verPass,
                        textInputAction: TextInputAction.done,
                        onSubmitted: (_) {
                          if (!cargando) {
                            setState(() => _avisoExito = null);
                            ref
                                .read(authControllerProvider.notifier)
                                .login(_correo.text.trim(), _pass.text);
                          }
                        },
                        decoration: InputDecoration(
                          labelText: 'Contraseña',
                          prefixIcon: const Icon(Icons.lock_outline),
                          suffixIcon: IconButton(
                            icon: Icon(_verPass
                                ? Icons.visibility_off_outlined
                                : Icons.visibility_outlined),
                            onPressed: () =>
                                setState(() => _verPass = !_verPass),
                          ),
                        ),
                      ),
                      const SizedBox(height: 20),
                      ElevatedButton(
                        onPressed: cargando
                            ? null
                            : () {
                                setState(() => _avisoExito = null);
                                ref
                                    .read(authControllerProvider.notifier)
                                    .login(_correo.text.trim(), _pass.text);
                              },
                        child: cargando
                            ? const SizedBox(
                                width: 22,
                                height: 22,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2.5,
                                  color: Colors.white,
                                ),
                              )
                            : const Text('Iniciar sesión'),
                      ),
                      if (state.puedeUsarHuella) ...[
                        const SizedBox(height: 12),
                        OutlinedButton.icon(
                          onPressed: cargando
                              ? null
                              : () {
                                  setState(() => _avisoExito = null);
                                  ref
                                      .read(authControllerProvider.notifier)
                                      .loginConHuella();
                                },
                          icon: const Icon(Icons.fingerprint),
                          label: const Text('Iniciar sesión con huella'),
                        ),
                        TextButton(
                          onPressed: cargando
                              ? null
                              : () async {
                                  _correo.clear();
                                  _pass.clear();
                                  await ref
                                      .read(authControllerProvider.notifier)
                                      .olvidarCuenta();
                                },
                          child: const Text('Cambiar de cuenta'),
                        ),
                      ],
                      const SizedBox(height: 8),
                      TextButton(
                        onPressed: cargando ? null : _irARegistro,
                        child: const Text('¿No tienes cuenta? Regístrate'),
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
