import 'package:dio/dio.dart';

class Failure {
  final String mensaje;
  const Failure(this.mensaje);
}

String mensajeDeError(Object e) {
  if (e is Failure) return e.mensaje;
  if (e is DioException) {
    final data = e.response?.data;
    if (data is Map && data['mensaje'] != null) {
      return data['mensaje'].toString();
    }
    switch (e.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
        return 'La conexión tardó demasiado. Verifica tu internet e intenta nuevamente.';
      case DioExceptionType.connectionError:
        return 'No pudimos conectarnos con el servidor. Revisa tu conexión e inténtalo de nuevo.';
      case DioExceptionType.badResponse:
        final code = e.response?.statusCode ?? 0;
        if (code >= 500) {
          return 'El servicio no está disponible en este momento. Intenta en unos minutos.';
        }
        return 'No pudimos completar la operación. Verifica tus datos e intenta de nuevo.';
      default:
        return 'Ocurrió un problema de comunicación. Intenta nuevamente.';
    }
  }
  try {
    final r = (e as dynamic).response?.data;
    if (r is Map && r['mensaje'] != null) return r['mensaje'].toString();
  } catch (_) {}
  return 'Ocurrió un inconveniente inesperado. Intenta nuevamente.';
}

/// Extrae el mapa de errores por campo de GenericResponse.datos si existe.
Map<String, String> erroresDeCampo(Object e) {
  try {
    final r = (e as dynamic).response?.data;
    if (r is Map && r['datos'] is Map) {
      final datos = r['datos'] as Map;
      final out = <String, String>{};
      datos.forEach((k, v) {
        if (k != null && v != null) {
          out[k.toString()] = v.toString();
        }
      });
      return out;
    }
  } catch (_) {}
  return const {};
}
