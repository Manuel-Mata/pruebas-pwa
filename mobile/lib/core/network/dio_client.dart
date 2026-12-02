import 'package:dio/dio.dart';
import '../constants/app_config.dart';
import '../storage/secure_store.dart';

class DioClient {
  final SecureStore store;
  final void Function()? onUnauthorized; // callback para forzar logout/redirect
  late final Dio dio;

  DioClient(this.store, {this.onUnauthorized}) {
    dio = Dio(BaseOptions(
      baseUrl: AppConfig.baseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 70), // GestoPago puede tardar ~62s
      headers: {'Content-Type': 'application/json'},
    ));
    dio.interceptors.add(InterceptorsWrapper(
      onRequest: (opts, handler) async {
        final path = opts.path;
        final esPublico = path.contains('/auth/login') ||
            path.contains('/auth/verify-otp') ||
            path.contains('/clientes/correo-disponible') ||
            (path == '/clientes' && opts.method.toUpperCase() == 'POST');
        if (!esPublico) {
          final t = await store.readToken();
          if (t != null) opts.headers['Authorization'] = 'Bearer $t';
        }
        handler.next(opts);
      },
      onError: (e, handler) async {
        final path = e.requestOptions.path;
        final esPublico = path.contains('/auth/login') ||
            path.contains('/auth/verify-otp') ||
            path.contains('/clientes/correo-disponible') ||
            (path == '/clientes' &&
                e.requestOptions.method.toUpperCase() == 'POST');
        if (e.response?.statusCode == 401 && !esPublico) {
          await store.clear();
          onUnauthorized?.call();
        }
        handler.next(e);
      },
    ));
  }
}
