class OpcionCatalogo {
  final int id;
  final String nombre;

  const OpcionCatalogo({required this.id, required this.nombre});

  factory OpcionCatalogo.fromJson(Map<String, dynamic> j) => OpcionCatalogo(
        id: (j['id'] as num?)?.toInt() ?? 0,
        nombre: j['nombre']?.toString() ?? '',
      );
}

class RangoSalarial {
  final int id;
  final String etiqueta;
  final double montoMin;
  final double montoMax;

  const RangoSalarial({
    required this.id,
    required this.etiqueta,
    required this.montoMin,
    required this.montoMax,
  });

  factory RangoSalarial.fromJson(Map<String, dynamic> j) {
    final min = j['montoMin'];
    final max = j['montoMax'];
    return RangoSalarial(
      id: (j['id'] as num?)?.toInt() ?? 0,
      etiqueta: j['etiqueta']?.toString() ?? '',
      montoMin: min is num ? min.toDouble() : double.tryParse('${min ?? 0}') ?? 0,
      montoMax: max is num ? max.toDouble() : double.tryParse('${max ?? 0}') ?? 0,
    );
  }
}

class CodigoPostalInfo {
  final String cp;
  final String estado;
  final String municipio;
  final List<String> colonias;

  const CodigoPostalInfo({
    required this.cp,
    required this.estado,
    required this.municipio,
    required this.colonias,
  });

  factory CodigoPostalInfo.fromJson(Map<String, dynamic> j) {
    final rawCols = j['colonias'];
    final cols = rawCols is List
        ? rawCols.map((e) => e.toString()).where((e) => e.isNotEmpty).toList()
        : <String>[];
    return CodigoPostalInfo(
      cp: j['cp']?.toString() ?? '',
      estado: j['estado']?.toString() ?? '',
      municipio: j['municipio']?.toString() ?? '',
      colonias: cols,
    );
  }
}

class RegistroResultado {
  final int? clienteId;
  final String? nombreCompleto;
  final String? numeroCuenta;
  final String? correo;
  final String? mensaje;

  const RegistroResultado({
    this.clienteId,
    this.nombreCompleto,
    this.numeroCuenta,
    this.correo,
    this.mensaje,
  });

  factory RegistroResultado.fromJson(Map<String, dynamic> j) => RegistroResultado(
        clienteId: (j['clienteId'] as num?)?.toInt(),
        nombreCompleto: j['nombreCompleto']?.toString(),
        numeroCuenta: j['numeroCuenta']?.toString(),
        correo: j['correo']?.toString(),
        mensaje: j['mensaje']?.toString(),
      );
}
