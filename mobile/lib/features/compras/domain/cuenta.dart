class Cuenta {
  final int id;
  final String numeroCuenta;
  final double saldo;
  final String estatus;
  const Cuenta({required this.id, required this.numeroCuenta, required this.saldo, required this.estatus});

  factory Cuenta.fromJson(Map<String, dynamic> j) {
    final s = j['saldo'];
    return Cuenta(
      id: j['id'] ?? 0,
      numeroCuenta: j['numeroCuenta'] ?? '',
      saldo: s is num ? s.toDouble() : double.tryParse('${s ?? 0}') ?? 0,
      estatus: j['estatus']?.toString() ?? '',
    );
  }
}
