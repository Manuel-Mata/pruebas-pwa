abstract class AuthRepository {
  Future<String> login(String correo, String password);   // dispara OTP; devuelve método: EMAIL | TOTP
  Future<void> verifyOtp(String correo, String codigo); // guarda el JWT
  Future<bool> haySesionVigente();
  Future<void> logout();
}
