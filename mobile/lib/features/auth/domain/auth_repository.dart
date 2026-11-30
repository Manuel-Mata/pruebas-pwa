abstract class AuthRepository {
  Future<void> login(String correo, String password);   // dispara OTP
  Future<void> verifyOtp(String correo, String codigo); // guarda el JWT
  Future<bool> haySesionVigente();
  Future<void> logout();
}
