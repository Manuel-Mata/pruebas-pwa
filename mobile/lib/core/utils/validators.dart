import 'dart:convert';

class PasswordCheck {
  final String id;
  final String label;
  final bool met;
  const PasswordCheck({required this.id, required this.label, required this.met});
}

class PasswordEvaluation {
  final List<PasswordCheck> checks;
  final bool allValid;
  const PasswordEvaluation({required this.checks, required this.allValid});
}

class Validadores {
  static final _regexNombre =
      RegExp(r'^[A-Za-zÁÉÍÓÚÜáéíóúüÑñ]+( [A-Za-zÁÉÍÓÚÜáéíóúüÑñ]+)*$');
  static final _regexCurp = RegExp(
    r'^[A-Z]{4}\d{6}[HM][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z\d]\d$',
    caseSensitive: false,
  );
  static final _regexRfc = RegExp(
    r'^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$',
    caseSensitive: false,
  );
  static final _regexTelefono = RegExp(r'^\d{10}$');
  static final _regexCp = RegExp(r'^\d{5}$');
  static final _regexCorreo =
      RegExp(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$');
  static final _regexTextoLibre = RegExp(
    r"^[\p{L}\p{N}][\p{L}\p{N} .,#°'/&()\-]*$",
    unicode: true,
  );

  /// Número exterior: obligatorio, máx. 10 caracteres. Formatos: 123, 45-B, 12A o S/N.
  static String? numeroExterior(String valor) {
    final v = valor.trim().toUpperCase();
    if (v.isEmpty) return 'El número exterior es obligatorio.';
    if (v.length > 10) return 'El número exterior debe tener máximo 10 caracteres.';
    if (v == 'S/N' || v == 'SN') return null;
    if (!RegExp(r'^\d{1,6}[A-Z]{0,3}(-[A-Z0-9]{1,4})?$').hasMatch(v)) {
      return 'Formato inválido. Ejemplos: 123, 45-B, 12A o S/N.';
    }
    return null;
  }

  /// Número interior: opcional, máx. 10 caracteres (letras, números y un guion).
  static String? numeroInterior(String valor) {
    final v = valor.trim();
    if (v.isEmpty) return null;
    if (v.length > 10) return 'El número interior debe tener máximo 10 caracteres.';
    if (!RegExp(r'^[A-Za-z0-9]+(-[A-Za-z0-9]+)?$').hasMatch(v)) {
      return 'Solo letras, números y un guion (ej. 4, 2-B).';
    }
    return null;
  }

  /// Valida la referencia/teléfono según el tipo de producto.
  /// Devuelve el mensaje de error, o null si es válida.
  static String? referencia(String valor, {required bool esTelefono}) {
    final v = valor.trim();
    if (v.isEmpty) {
      return esTelefono
          ? 'Ingresa el número telefónico.'
          : 'Ingresa la referencia.';
    }
    if (esTelefono) {
      if (!_regexTelefono.hasMatch(v)) {
        return 'El teléfono debe tener exactamente 10 dígitos.';
      }
    } else {
      if (v.length < 3) return 'La referencia es muy corta (mín. 3).';
      if (v.length > 50) return 'La referencia es muy larga (máx. 50).';
      if (!RegExp(r'^[A-Za-z0-9\-]+$').hasMatch(v)) {
        return 'La referencia solo admite letras, números y guiones.';
      }
    }
    return null;
  }

  static int contarPalabras(String texto) {
    final trimmed = texto.trim();
    if (trimmed.isEmpty) return 0;
    return trimmed.split(RegExp(r'\s+')).length;
  }

  static String? nombreCampo(
    String valor, {
    String etiqueta = 'El campo',
    bool obligatorio = true,
  }) {
    if (valor.trim().isEmpty) {
      return obligatorio ? '$etiqueta es obligatorio.' : null;
    }
    if (valor.startsWith(' ') || valor.endsWith(' ') || valor.contains('  ')) {
      return '$etiqueta no debe iniciar/terminar con espacios ni tener dobles espacios.';
    }
    if (valor.length < 2 || valor.length > 255) {
      return '$etiqueta debe tener entre 2 y 255 caracteres.';
    }
    final palabras = contarPalabras(valor);
    if (palabras > 36) {
      return '$etiqueta no puede exceder 36 palabras (tiene $palabras).';
    }
    if (!_regexNombre.hasMatch(valor)) {
      return '$etiqueta solo debe contener letras (incluye acentos y ñ) y espacios simples.';
    }
    return null;
  }

  static String? curp(String valor, {bool obligatorio = true}) {
    final limpio = valor.trim().toUpperCase();
    if (limpio.isEmpty) {
      return obligatorio ? 'La CURP es obligatoria.' : null;
    }
    if (limpio.length != 18 || !_regexCurp.hasMatch(limpio)) {
      return 'La CURP debe tener 18 caracteres con formato oficial válido.';
    }
    return null;
  }

  static String? rfc(String valor, {bool obligatorio = true}) {
    final limpio = valor.trim().toUpperCase();
    if (limpio.isEmpty) {
      return obligatorio ? 'El RFC es obligatorio.' : null;
    }
    if ((limpio.length != 12 && limpio.length != 13) ||
        !_regexRfc.hasMatch(limpio)) {
      return 'El RFC debe tener 12 o 13 caracteres con formato oficial válido.';
    }
    return null;
  }

  static String? correo(String valor, {bool obligatorio = true}) {
    final limpio = valor.trim();
    if (limpio.isEmpty) {
      return obligatorio ? 'El correo es obligatorio.' : null;
    }
    if (limpio.length > 100) {
      return 'El correo no debe exceder 100 caracteres.';
    }
    if (!_regexCorreo.hasMatch(limpio)) {
      return 'El formato del correo electrónico no es válido.';
    }
    return null;
  }

  static String? telefono(
    String valor, {
    bool obligatorio = true,
    String etiqueta = 'El teléfono',
  }) {
    final limpio = valor.trim();
    if (limpio.isEmpty) {
      return obligatorio ? '$etiqueta es obligatorio.' : null;
    }
    if (!_regexTelefono.hasMatch(limpio)) {
      return '$etiqueta debe tener exactamente 10 dígitos numéricos.';
    }
    return null;
  }

  static String? cp(String valor) {
    final limpio = valor.trim();
    if (limpio.isEmpty) return 'El código postal es obligatorio.';
    if (!_regexCp.hasMatch(limpio)) {
      return 'El código postal debe tener exactamente 5 dígitos.';
    }
    return null;
  }

  static String? textoLibre(
    String valor, {
    required String etiqueta,
    int max = 100,
    bool obligatorio = true,
  }) {
    if (valor.trim().isEmpty) {
      return obligatorio ? '$etiqueta es obligatorio.' : null;
    }
    if (valor.length > max) {
      return '$etiqueta debe tener máximo $max caracteres.';
    }
    if (!_regexTextoLibre.hasMatch(valor)) {
      return '$etiqueta contiene caracteres no permitidos.';
    }
    return null;
  }

  static String? mayoriaEdad(String fechaIso) {
    if (fechaIso.trim().isEmpty) {
      return 'La fecha de nacimiento es obligatoria.';
    }
    final nac = DateTime.tryParse(fechaIso.trim());
    final now = DateTime.now();
    final hoy = DateTime(now.year, now.month, now.day);
    if (nac == null || !nac.isBefore(hoy)) {
      return 'La fecha de nacimiento debe ser en el pasado.';
    }
    var edad = hoy.year - nac.year;
    if (hoy.month < nac.month ||
        (hoy.month == nac.month && hoy.day < nac.day)) {
      edad -= 1;
    }
    if (edad < 18) {
      return 'El cliente debe tener al menos 18 años.';
    }
    return null;
  }

  static PasswordEvaluation evaluarPassword(
    String password, [
    String? confirmPassword,
  ]) {
    final bytesLen = utf8.encode(password).length;
    final checks = <PasswordCheck>[
      PasswordCheck(
        id: 'len',
        label: 'Entre 8 y 72 caracteres',
        met: password.length >= 8 && bytesLen <= 72,
      ),
      PasswordCheck(
        id: 'upper',
        label: 'Al menos una letra mayúscula (A-Z)',
        met: RegExp(r'[A-Z]').hasMatch(password),
      ),
      PasswordCheck(
        id: 'lower',
        label: 'Al menos una letra minúscula (a-z)',
        met: RegExp(r'[a-z]').hasMatch(password),
      ),
      PasswordCheck(
        id: 'digit',
        label: 'Al menos un número (0-9)',
        met: RegExp(r'\d').hasMatch(password),
      ),
      PasswordCheck(
        id: 'symbol',
        label: 'Al menos un símbolo o carácter especial (!@#\$%...)',
        met: RegExp(r'[^A-Za-z0-9]').hasMatch(password),
      ),
      PasswordCheck(
        id: 'nospace',
        label: 'Sin espacios en blanco',
        met: password.isNotEmpty && !RegExp(r'\s').hasMatch(password),
      ),
    ];

    if (confirmPassword != null) {
      checks.add(PasswordCheck(
        id: 'match',
        label: 'Coincide con la confirmación de contraseña',
        met: password.isNotEmpty && password == confirmPassword,
      ));
    }

    return PasswordEvaluation(
      checks: checks,
      allValid: checks.every((c) => c.met),
    );
  }
}
