class DomicilioPerfil {
  final String calle;
  final String numeroExterior;
  final String? numeroInterior;
  final String colonia;
  final String municipio;
  final String estado;
  final String pais;
  final String cp;

  const DomicilioPerfil({
    required this.calle,
    required this.numeroExterior,
    this.numeroInterior,
    required this.colonia,
    required this.municipio,
    required this.estado,
    required this.pais,
    required this.cp,
  });

  factory DomicilioPerfil.fromJson(Map<String, dynamic> j) => DomicilioPerfil(
        calle: j['calle']?.toString() ?? '',
        numeroExterior: j['numeroExterior']?.toString() ?? '',
        numeroInterior: j['numeroInterior']?.toString(),
        colonia: j['colonia']?.toString() ?? '',
        municipio: j['municipio']?.toString() ?? '',
        estado: j['estado']?.toString() ?? '',
        pais: j['pais']?.toString() ?? '',
        cp: j['cp']?.toString() ?? '',
      );

  String get direccionCompleta {
    final ext = numeroExterior.isNotEmpty ? ' #$numeroExterior' : '';
    final interior = (numeroInterior != null && numeroInterior!.isNotEmpty)
        ? ' Int. $numeroInterior'
        : '';
    return '$calle$ext$interior, Col. $colonia, $municipio, $estado, CP $cp';
  }
}

class PerfilCliente {
  final int id;
  final String nombre;
  final String? segundoNombre;
  final String apellidoPaterno;
  final String apellidoMaterno;
  final String fechaNacimiento;
  final String sexo;
  final String nacionalidad;
  final String estadoCivil;
  final String telefonoMovil;
  final String? telefonoAlterno;
  final String curp;
  final String rfc;
  final String correo;
  final String? ocupacion;
  final String? puesto;
  final String? rangoSalarial;
  final String? empresa;
  final DomicilioPerfil? domicilio;

  const PerfilCliente({
    required this.id,
    required this.nombre,
    this.segundoNombre,
    required this.apellidoPaterno,
    required this.apellidoMaterno,
    required this.fechaNacimiento,
    required this.sexo,
    required this.nacionalidad,
    required this.estadoCivil,
    required this.telefonoMovil,
    this.telefonoAlterno,
    required this.curp,
    required this.rfc,
    required this.correo,
    this.ocupacion,
    this.puesto,
    this.rangoSalarial,
    this.empresa,
    this.domicilio,
  });

  String get nombreCompleto => [
        nombre,
        segundoNombre,
        apellidoPaterno,
        apellidoMaterno,
      ].where((e) => e != null && e.trim().isNotEmpty).join(' ');

  factory PerfilCliente.fromJson(Map<String, dynamic> j) {
    final dom = j['domicilio'];
    return PerfilCliente(
      id: (j['id'] as num?)?.toInt() ?? 0,
      nombre: j['nombre']?.toString() ?? '',
      segundoNombre: j['segundoNombre']?.toString(),
      apellidoPaterno: j['apellidoPaterno']?.toString() ?? '',
      apellidoMaterno: j['apellidoMaterno']?.toString() ?? '',
      fechaNacimiento: j['fechaNacimiento']?.toString() ?? '',
      sexo: j['sexo']?.toString() ?? '',
      nacionalidad: j['nacionalidad']?.toString() ?? '',
      estadoCivil: j['estadoCivil']?.toString() ?? '',
      telefonoMovil: j['telefonoMovil']?.toString() ?? '',
      telefonoAlterno: j['telefonoAlterno']?.toString(),
      curp: j['curp']?.toString() ?? '',
      rfc: j['rfc']?.toString() ?? '',
      correo: j['correo']?.toString() ?? '',
      ocupacion: j['ocupacion']?.toString(),
      puesto: j['puesto']?.toString(),
      rangoSalarial: j['rangoSalarial']?.toString(),
      empresa: j['empresa']?.toString(),
      domicilio: dom is Map<String, dynamic> ? DomicilioPerfil.fromJson(dom) : null,
    );
  }
}
