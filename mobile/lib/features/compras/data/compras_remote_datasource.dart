import 'package:dio/dio.dart';
import '../domain/cuenta.dart';
import '../domain/transaccion.dart';

class ComprasRemoteDataSource {
  final Dio dio;
  ComprasRemoteDataSource(this.dio);

  List<Map<String, dynamic>> _lista(dynamic data) {
    final raw = (data is Map && data['datos'] != null) ? data['datos'] : data;
    return raw is List ? raw.cast<Map<String, dynamic>>() : [];
  }

  Future<List<Cuenta>> misCuentas() async {
    final res = await dio.get('/cuentas/me');
    return _lista(res.data).map(Cuenta.fromJson).toList();
  }

  Future<List<Transaccion>> historial() async {
    final res = await dio.get('/compras/historial');
    return _lista(res.data).map(Transaccion.fromJson).toList();
  }

  Future<Transaccion> comprar({
    required int cuentaId,
    required int idServicio,
    required int idProducto,
    required String referenciaPago,
    required String idempotencyKey,
  }) async {
    final res = await dio.post('/compras', data: {
      'cuentaId': cuentaId,
      'idServicio': idServicio,
      'idProducto': idProducto,
      'referenciaPago': referenciaPago,
      'idempotencyKey': idempotencyKey,
    });
    final d = res.data;
    final datos = (d is Map && d['datos'] != null) ? d['datos'] : d;
    return Transaccion.fromJson(datos as Map<String, dynamic>);
  }
}
