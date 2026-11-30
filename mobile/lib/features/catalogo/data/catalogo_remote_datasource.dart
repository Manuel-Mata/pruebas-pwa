import 'package:dio/dio.dart';
import '../domain/producto.dart';

class CatalogoRemoteDataSource {
  final Dio dio;
  CatalogoRemoteDataSource(this.dio);

  Future<List<Producto>> listar() async {
    final res = await dio.get('/catalogos/productos');
    final data = res.data;
    final lista = data is List ? data : (data is Map ? (data['datos'] ?? []) : []);
    return (lista as List)
        .map((e) => Producto.fromJson(e as Map<String, dynamic>))
        .toList();
  }
}
