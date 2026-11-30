import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../constants/app_config.dart';

class SecureStore {
  final _s = const FlutterSecureStorage();

  Future<void> saveToken(String t) async {
    await _s.write(key: AppConfig.kToken, value: t);
    if (await biometricOn()) {
      await _s.write(key: AppConfig.kBiometricToken, value: t);
    }
  }

  Future<String?> readToken() => _s.read(key: AppConfig.kToken);

  Future<void> saveEmail(String email) =>
      _s.write(key: AppConfig.kSavedEmail, value: email.trim());

  Future<String?> readEmail() => _s.read(key: AppConfig.kSavedEmail);

  Future<void> enableBiometricWithToken(String token, String? email) async {
    await _s.write(key: AppConfig.kBiometricOn, value: '1');
    await _s.write(key: AppConfig.kBiometricToken, value: token);
    if (email != null && email.trim().isNotEmpty) {
      await saveEmail(email);
    }
  }

  Future<String?> readBiometricToken() => _s.read(key: AppConfig.kBiometricToken);

  Future<void> disableBiometric() async {
    await _s.write(key: AppConfig.kBiometricOn, value: '0');
    await _s.delete(key: AppConfig.kBiometricToken);
  }

  Future<void> setBiometric(bool on) async {
    await _s.write(key: AppConfig.kBiometricOn, value: on ? '1' : '0');
    if (!on) {
      await _s.delete(key: AppConfig.kBiometricToken);
    }
  }

  Future<bool> biometricOn() async =>
      (await _s.read(key: AppConfig.kBiometricOn)) == '1';

  /// Cierra la sesión actual conservando el respaldo biométrico si el usuario lo activó.
  Future<void> logoutSessionOnly() => _s.delete(key: AppConfig.kToken);

  Future<void> clear() => _s.deleteAll();
}
