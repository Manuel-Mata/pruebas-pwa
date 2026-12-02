import 'package:dio/dio.dart';
import '../../../core/error/failure.dart';

class AuthRemoteDataSource {
  final Dio dio;
  AuthRemoteDataSource(this.dio);

  Future<String> login(String correo, String password) async {
    final res = await dio
        .post('/auth/login', data: {'correo': correo, 'password': password});
    final data = res.data;
    final datos = (data is Map && data['datos'] is Map) ? data['datos'] : data;
    final metodo = (datos is Map) ? datos['metodo']?.toString() : null;
    return metodo == 'TOTP' ? 'TOTP' : 'EMAIL';
  }

  Future<String> verifyOtp(String correo, String codigo) async {
    final res = await dio.post('/auth/verify-otp',
        data: {'correo': correo, 'codigo': codigo});
    final data = res.data;
    final datos = (data is Map && data['datos'] != null) ? data['datos'] : data;
    final token = (datos is Map) ? datos['token'] as String? : null;
    if (token == null) throw const Failure('El servidor no devolvió un token.');
    return token;
  }
}
