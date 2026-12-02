import 'package:dio/dio.dart';
import '../domain/perfil_cliente.dart';

class PerfilRemoteDataSource {
  final Dio dio;
  PerfilRemoteDataSource(this.dio);

  Future<PerfilCliente> obtenerMiPerfil() async {
    final res = await dio.get('/clientes/me');
    final data = res.data;
    final datos = (data is Map && data['datos'] != null) ? data['datos'] : data;
    return PerfilCliente.fromJson(datos as Map<String, dynamic>);
  }

  Future<void> cambiarPassword({
    required String passwordActual,
    required String passwordNueva,
  }) async {
    await dio.patch('/clientes/me/password', data: {
      'passwordActual': passwordActual,
      'passwordNueva': passwordNueva,
    });
  }

  Future<bool> totpHabilitado() async {
    final res = await dio.get('/auth/totp/estado');
    final data = res.data;
    final datos = (data is Map && data['datos'] != null) ? data['datos'] : data;
    return datos is Map && datos['habilitado'] == true;
  }

  /// Devuelve {secreto, otpauthUri}.
  Future<Map<String, String>> totpIniciar() async {
    final res = await dio.post('/auth/totp/setup');
    final data = res.data;
    final datos = (data is Map && data['datos'] != null) ? data['datos'] : data;
    return {
      'secreto': '${datos['secreto']}',
      'otpauthUri': '${datos['otpauthUri']}',
    };
  }

  Future<void> totpConfirmar(String accion, String codigo) async {
    await dio.post('/auth/totp/$accion', data: {'codigo': codigo});
  }
}
