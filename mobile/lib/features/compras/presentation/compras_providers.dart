import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/providers.dart';
import '../data/compras_remote_datasource.dart';
import '../domain/cuenta.dart';
import '../domain/transaccion.dart';

final comprasDataSourceProvider =
    Provider((ref) => ComprasRemoteDataSource(ref.watch(dioProvider)));

final misCuentasProvider = FutureProvider.autoDispose<List<Cuenta>>(
    (ref) => ref.watch(comprasDataSourceProvider).misCuentas());

final historialProvider = FutureProvider.autoDispose<List<Transaccion>>(
    (ref) => ref.watch(comprasDataSourceProvider).historial());
