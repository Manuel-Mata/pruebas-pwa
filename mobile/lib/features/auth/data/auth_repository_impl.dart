import '../../../core/storage/secure_store.dart';
import '../../../core/utils/jwt.dart';
import '../domain/auth_repository.dart';
import 'auth_remote_datasource.dart';

class AuthRepositoryImpl implements AuthRepository {
  final AuthRemoteDataSource remote;
  final SecureStore store;
  AuthRepositoryImpl(this.remote, this.store);

  @override
  Future<String> login(String correo, String password) =>
      remote.login(correo, password);

  @override
  Future<void> verifyOtp(String correo, String codigo) async {
    final token = await remote.verifyOtp(correo, codigo);
    await store.saveToken(token);
  }

  @override
  Future<bool> haySesionVigente() async {
    final t = await store.readToken();
    return t != null && jwtVigente(t);
  }

  @override
  Future<void> logout() => store.logoutSessionOnly();
}
