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
}
