import 'package:dio/dio.dart';
import '../domain/registro_models.dart';

class RegistroRemoteDataSource {
  final Dio dio;
  RegistroRemoteDataSource(this.dio);

  dynamic _unwrap(dynamic data) {
    if (data is Map && data['datos'] != null) return data['datos'];
    return data;
  }

  List<Map<String, dynamic>> _lista(dynamic data) {
    final raw = _unwrap(data);
    return raw is List ? raw.cast<Map<String, dynamic>>() : [];
  }

  Future<List<OpcionCatalogo>> obtenerOcupaciones() async {
    final res = await dio.get('/catalogos/ocupaciones');
    return _lista(res.data).map(OpcionCatalogo.fromJson).toList();
  }

  Future<List<OpcionCatalogo>> obtenerPuestos() async {
    final res = await dio.get('/catalogos/puestos');
    return _lista(res.data).map(OpcionCatalogo.fromJson).toList();
  }

  Future<List<RangoSalarial>> obtenerRangosSalariales() async {
    final res = await dio.get('/catalogos/rangos-salariales');
    return _lista(res.data).map(RangoSalarial.fromJson).toList();
  }

  Future<CodigoPostalInfo> consultarCodigoPostal(String cp) async {
    final res = await dio.post('/catalogos/codigo-postal', data: {'cp': cp});
    final datos = _unwrap(res.data);
    return CodigoPostalInfo.fromJson(datos as Map<String, dynamic>);
  }

  Future<bool> correoDisponible(String correo) async {
    final res = await dio.get(
      '/clientes/correo-disponible',
      queryParameters: {'correo': correo},
    );
    final datos = _unwrap(res.data);
    if (datos is bool) return datos;
    if (datos is Map && datos['disponible'] is bool) {
      return datos['disponible'] as bool;
    }
    return true;
  }

  Future<RegistroResultado> registrarCliente(
      Map<String, dynamic> payload) async {
    final res = await dio.post('/clientes', data: payload);
    final datos = _unwrap(res.data);
    if (datos is Map<String, dynamic>) {
      return RegistroResultado.fromJson(datos);
    }
    return const RegistroResultado();
  }
}
