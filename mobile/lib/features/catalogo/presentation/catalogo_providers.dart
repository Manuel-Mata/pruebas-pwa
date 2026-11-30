import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/providers.dart';
import '../data/catalogo_remote_datasource.dart';
import '../domain/producto.dart';

final catalogoProvider = FutureProvider.autoDispose<List<Producto>>((ref) async {
  final dio = ref.watch(dioProvider);
  return CatalogoRemoteDataSource(dio).listar();
});
