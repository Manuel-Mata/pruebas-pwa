import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/app_navigator.dart';
import 'core/session_signal.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/presentation/auth_controller.dart';
import 'features/auth/presentation/login_page.dart';
import 'features/auth/presentation/otp_page.dart';
import 'features/auth/presentation/biometric_gate_page.dart';
import 'features/home/presentation/home_shell.dart';

void main() => runApp(const ProviderScope(child: GestoPagoApp()));

class GestoPagoApp extends StatelessWidget {
  const GestoPagoApp({super.key});
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'GestoPago',
      navigatorKey: navigatorKey,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      home: const RootGate(),
    );
  }
}

class RootGate extends ConsumerStatefulWidget {
  const RootGate({super.key});
  @override
  ConsumerState<RootGate> createState() => _RootGateState();
}

class _RootGateState extends ConsumerState<RootGate> {
  @override
  void initState() {
    super.initState();
    Future.microtask(() => ref.read(authControllerProvider.notifier).iniciar());
  }

  @override
  Widget build(BuildContext context) {
    // Ante un 401 (señal), la sesión se da por terminada y vuelve a login.
    ref.listen(sesionExpiradaSignal, (_, _) {
      ref.read(authControllerProvider.notifier).sesionExpirada();
    });

    final state = ref.watch(authControllerProvider);
    switch (state.fase) {
      case AuthFase.iniciando:
        return const Scaffold(body: Center(child: CircularProgressIndicator()));
      case AuthFase.bloqueadoBiometria:
        return const BiometricGatePage();
      case AuthFase.autenticado:
        return const HomeShell();
      default:
        final enFlujoOtp =
            state.correo.isNotEmpty && state.fase != AuthFase.inicial;
        return enFlujoOtp ? const OtpPage() : const LoginPage();
    }
  }
}
