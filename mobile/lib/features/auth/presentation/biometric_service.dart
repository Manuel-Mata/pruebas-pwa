import 'package:flutter/services.dart';
import 'package:local_auth/local_auth.dart';

class BiometricResult {
  final bool autenticado;
  final String? mensaje;
  const BiometricResult({required this.autenticado, this.mensaje});
}

class BiometricService {
  final _auth = LocalAuthentication();

  Future<bool> disponible() async {
    try {
      final supported = await _auth.isDeviceSupported();
      final canCheck = await _auth.canCheckBiometrics;
      final list = await _auth.getAvailableBiometrics();
      return supported && (canCheck || list.isNotEmpty);
    } catch (_) {
      return false;
    }
  }

  Future<BiometricResult> autenticar() async {
    try {
      final ok = await _auth.authenticate(
        localizedReason: 'Coloca tu huella digital para ingresar a GestoPago',
        options: const AuthenticationOptions(
          biometricOnly: true,
          stickyAuth: true,
        ),
      );
      return BiometricResult(
        autenticado: ok,
        mensaje: ok ? null : 'Autenticación con huella cancelada.',
      );
    } on PlatformException catch (e) {
      switch (e.code) {
        case 'NotEnrolled':
          return const BiometricResult(
            autenticado: false,
            mensaje:
                'No tienes huellas registradas en este dispositivo. Configúralas en Ajustes.',
          );
        case 'LockedOut':
        case 'PermanentlyLockedOut':
          return const BiometricResult(
            autenticado: false,
            mensaje:
                'El lector de huella se bloqueó temporalmente por demasiados intentos.',
          );
        case 'NotAvailable':
          return const BiometricResult(
            autenticado: false,
            mensaje: 'El lector de huella no está disponible en este momento.',
          );
        default:
          return const BiometricResult(
            autenticado: false,
            mensaje: 'No pudimos verificar tu huella digital. Intenta de nuevo.',
          );
      }
    } catch (_) {
      return const BiometricResult(
        autenticado: false,
        mensaje: 'No pudimos verificar tu huella digital. Intenta de nuevo.',
      );
    }
  }
}
