// Reglas de validación en cliente alineadas con Patrones.java, @MaximoPalabras(36) y PasswordSeguraValidator.java

const REGEX_NOMBRE = /^[A-Za-zÁÉÍÓÚÜáéíóúüÑñ]+( [A-Za-zÁÉÍÓÚÜáéíóúüÑñ]+)*$/;
const REGEX_CURP = /^[A-Z]{4}\d{6}[HM][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z\d]\d$/i;
const REGEX_RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/i;
const REGEX_TELEFONO = /^\d{10}$/;
const REGEX_CP = /^\d{5}$/;
const REGEX_CORREO = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
const REGEX_TEXTO_LIBRE = /^[\p{L}\p{N}][\p{L}\p{N} .,#°'/&()-]*$/u;
const REGEX_NUMERO_EXTERIOR = /^(S\/N|[Ss]\/[Nn]|\d+[A-Za-z]{0,3}(-\d+[A-Za-z]{0,3})?)$/;

export function contarPalabras(texto) {
  if (!texto || !texto.trim()) return 0;
  return texto.trim().split(/\s+/).length;
}

export function validarNombreCampo(valor, etiqueta = 'El campo', obligatorio = true) {
  if (!valor || valor.trim() === '') {
    return obligatorio ? `${etiqueta} es obligatorio.` : '';
  }
  if (valor.startsWith(' ') || valor.endsWith(' ') || valor.includes('  ')) {
    return `${etiqueta} no debe iniciar/terminar con espacios ni tener dobles espacios.`;
  }
  if (valor.length < 2 || valor.length > 255) {
    return `${etiqueta} debe tener entre 2 y 255 caracteres.`;
  }
  const palabras = contarPalabras(valor);
  if (palabras > 36) {
    return `${etiqueta} no puede exceder 36 palabras (tiene ${palabras}).`;
  }
  if (!REGEX_NOMBRE.test(valor)) {
    return `${etiqueta} solo debe contener letras (incluye acentos y ñ) y espacios simples.`;
  }
  return '';
}

export function validarCurp(valor, obligatorio = true) {
  if (!valor || !valor.trim()) return obligatorio ? 'La CURP es obligatoria.' : '';
  const limpio = valor.trim().toUpperCase();
  if (limpio.length !== 18 || !REGEX_CURP.test(limpio)) {
    return 'La CURP debe tener 18 caracteres con formato oficial válido.';
  }
  return '';
}

export function validarRfc(valor, obligatorio = true) {
  if (!valor || !valor.trim()) return obligatorio ? 'El RFC es obligatorio.' : '';
  const limpio = valor.trim().toUpperCase();
  if ((limpio.length !== 12 && limpio.length !== 13) || !REGEX_RFC.test(limpio)) {
    return 'El RFC debe tener 12 o 13 caracteres con formato oficial válido.';
  }
  return '';
}

export function validarCorreo(valor, obligatorio = true) {
  if (!valor || !valor.trim()) return obligatorio ? 'El correo es obligatorio.' : '';
  const limpio = valor.trim();
  if (limpio.length > 100) return 'El correo no debe exceder 100 caracteres.';
  if (!REGEX_CORREO.test(limpio)) return 'El formato del correo electrónico no es válido.';
  return '';
}

export function validarTelefono(valor, obligatorio = true, etiqueta = 'El teléfono') {
  if (!valor || !valor.trim()) return obligatorio ? `${etiqueta} es obligatorio.` : '';
  if (!REGEX_TELEFONO.test(valor.trim())) return `${etiqueta} debe tener exactamente 10 dígitos numéricos.`;
  return '';
}

export function validarCp(valor) {
  if (!valor || !valor.trim()) return 'El código postal es obligatorio.';
  if (!REGEX_CP.test(valor.trim())) return 'El código postal debe tener exactamente 5 dígitos.';
  return '';
}

export function validarTextoLibre(valor, etiqueta, max = 100, obligatorio = true) {
  if (!valor || !valor.trim()) return obligatorio ? `${etiqueta} es obligatorio.` : '';
  if (valor.length > max) return `${etiqueta} debe tener máximo ${max} caracteres.`;
  if (!REGEX_TEXTO_LIBRE.test(valor)) {
    return `${etiqueta} contiene caracteres no permitidos.`;
  }
  return '';
}

export function validarNumeroExterior(valor, obligatorio = true) {
  if (!valor || !valor.trim()) return obligatorio ? 'El número exterior es obligatorio.' : '';
  const limpio = valor.trim();
  if (limpio.length > 10) return 'El número exterior debe tener máximo 10 caracteres.';
  if (!REGEX_NUMERO_EXTERIOR.test(limpio)) {
    return 'El número exterior debe ser numérico (ej. 123, 45-B) o "S/N".';
  }
  return '';
}

/** Número interior: opcional, máximo 10 caracteres, solo letras, dígitos y guion (ej. 4, 2-B, PB). */
export function validarNumeroInterior(valor, obligatorio = false) {
  if (!valor || !valor.trim()) return obligatorio ? 'El número interior es obligatorio.' : '';
  const limpio = valor.trim();
  if (limpio.length > 10) return 'El número interior debe tener máximo 10 caracteres.';
  if (!/^[A-Za-z0-9]+(-[A-Za-z0-9]+)?$/.test(limpio)) {
    return 'El número interior solo admite letras, números y un guion (ej. 4, 2-B).';
  }
  return '';
}

/** Elimina dígitos y símbolos de un nombre o apellido (solo letras, acentos, ñ y espacios simples). */
export function sanitizarNombre(valor = '') {
  return valor
    .replace(/[^A-Za-zÁÉÍÓÚÜáéíóúüÑñ ]/g, '')
    .replace(/ {2,}/g, ' ')
    .replace(/^ /, '')
    .slice(0, 60);
}

/** Número exterior/interior: mayúsculas, solo A-Z, 0-9, "/" y "-", máximo 10 caracteres. */
export function sanitizarNumeroDomicilio(valor = '') {
  return valor.toUpperCase().replace(/[^A-Z0-9/-]/g, '').slice(0, 10);
}

export function validarMayoriaEdad(fechaIso) {
  if (!fechaIso) return 'La fecha de nacimiento es obligatoria.';
  const hoy = new Date();
  const nac = new Date(`${fechaIso}T00:00:00`);
  if (Number.isNaN(nac.getTime()) || nac >= hoy) {
    return 'La fecha de nacimiento debe ser en el pasado.';
  }
  let edad = hoy.getFullYear() - nac.getFullYear();
  const m = hoy.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) {
    edad -= 1;
  }
  if (edad < 18) return 'El cliente debe tener al menos 18 años.';
  return '';
}

export function evaluarPassword(password = '', confirmPassword = null) {
  const bytesLen = new TextEncoder().encode(password).length;
  const checks = [
    {
      id: 'len',
      label: 'Entre 8 y 72 caracteres',
      met: password.length >= 8 && bytesLen <= 72,
    },
    {
      id: 'upper',
      label: 'Al menos una letra mayúscula (A-Z)',
      met: /[A-Z]/.test(password),
    },
    {
      id: 'lower',
      label: 'Al menos una letra minúscula (a-z)',
      met: /[a-z]/.test(password),
    },
    {
      id: 'digit',
      label: 'Al menos un número (0-9)',
      met: /\d/.test(password),
    },
    {
      id: 'symbol',
      label: 'Al menos un símbolo o carácter especial (!@#$%...)',
      met: /[^A-Za-z0-9]/.test(password),
    },
    {
      id: 'nospace',
      label: 'Sin espacios en blanco',
      met: password.length > 0 && !/\s/.test(password),
    },
  ];

  if (confirmPassword !== null) {
    checks.push({
      id: 'match',
      label: 'Coincide con la confirmación de contraseña',
      met: password.length > 0 && password === confirmPassword,
    });
  }

  return {
    checks,
    allValid: checks.every((c) => c.met),
  };
}
