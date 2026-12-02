class Transaccion {
  final int id;
  final String upc;
  final String estado;
  final double monto;
  final String? idTxGestoPago;
  final String? numAutorizacion;
  final String? mensaje;
  final String? fechaSolicitud;
  final String? productoNombre;
  final String? servicioNombre;
  final String? referenciaPago;
  final int? idServicio;
  final int? idProducto;
  final String? leyenda;
  final bool? ticketEnviado;

  const Transaccion({
    required this.id,
    required this.upc,
    required this.estado,
    required this.monto,
    this.idTxGestoPago,
    this.numAutorizacion,
    this.mensaje,
    this.fechaSolicitud,
    this.productoNombre,
    this.servicioNombre,
    this.referenciaPago,
    this.idServicio,
    this.idProducto,
    this.leyenda,
    this.ticketEnviado,
  });

  bool get exitosa => estado == 'EXITOSA';

  factory Transaccion.fromJson(Map<String, dynamic> j) {
    final m = j['monto'];
    return Transaccion(
      id: j['id'] ?? 0,
      upc: j['upc'] ?? '',
      estado: j['estado']?.toString() ?? '',
      monto: m is num ? m.toDouble() : double.tryParse('${m ?? 0}') ?? 0,
      idTxGestoPago: j['idTxGestoPago'],
      numAutorizacion: j['numAutorizacion'],
      mensaje: j['mensaje'],
      fechaSolicitud: j['fechaSolicitud']?.toString(),
      productoNombre: j['productoNombre'],
      servicioNombre: j['servicioNombre'],
      referenciaPago: j['referenciaPago'],
      idServicio: j['idServicio'],
      idProducto: j['idProducto'],
      leyenda: j['leyenda'],
      ticketEnviado: j['ticketEnviado'] is bool ? j['ticketEnviado'] : null,
    );
  }
}
