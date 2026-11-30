class Producto {
  final int idProducto;
  final int idServicio;
  final String producto;
  final String servicio;
  final double precio;
  final int? tipoFront;
  final String? legend;

  const Producto({
    required this.idProducto,
    required this.idServicio,
    required this.producto,
    required this.servicio,
    required this.precio,
    this.tipoFront,
    this.legend,
  });

  factory Producto.fromJson(Map<String, dynamic> j) {
    final p = j['precio'];
    return Producto(
      idProducto: j['idProducto'] ?? 0,
      idServicio: j['idServicio'] ?? 0,
      producto: j['producto'] ?? '',
      servicio: j['servicio'] ?? '',
      precio: p is num ? p.toDouble() : double.tryParse('${p ?? 0}') ?? 0,
      tipoFront: j['tipoFront'],
      legend: j['legend'],
    );
  }
}
