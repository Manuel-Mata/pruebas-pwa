import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import '../../../core/error/failure.dart';
import '../../../core/providers.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/utils/validators.dart';
import '../data/registro_remote_datasource.dart';
import '../domain/registro_models.dart';
import 'password_checklist_widget.dart';

final registroDataSourceProvider = Provider<RegistroRemoteDataSource>(
  (ref) => RegistroRemoteDataSource(ref.watch(dioProvider)),
);

class _UpperCaseFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    return newValue.copyWith(text: newValue.text.toUpperCase());
  }
}

enum _CorreoEstado { idle, checking, available, taken, error }

const List<String> _tituloPorPaso = [
  'Datos personales',
  'Identificación oficial',
  'Contacto',
  'Información laboral',
  'Domicilio',
  'Credenciales de acceso',
];

const Map<int, List<String>> _camposPorPaso = {
  0: ['nombre', 'segundoNombre', 'apellidoPaterno', 'apellidoMaterno', 'fechaNacimiento'],
  1: ['curp', 'rfc'],
  2: ['correo', 'telefonoMovil', 'telefonoAlterno'],
  3: ['ocupacionId', 'puestoId', 'rangoSalarialId', 'empresa'],
  4: ['cp', 'colonia', 'calle', 'numeroExterior', 'numeroInterior'],
  5: [],
};

class RegistroPage extends ConsumerStatefulWidget {
  const RegistroPage({super.key});

  @override
  ConsumerState<RegistroPage> createState() => _RegistroPageState();
}

class _RegistroPageState extends ConsumerState<RegistroPage> {
  // Paso actual del wizard (0..5)
  int _pasoActual = 0;
  bool _mostrarErroresPaso = false;

  // 1. Datos personales
  final _nombre = TextEditingController();
  final _segundoNombre = TextEditingController();
  final _apellidoPaterno = TextEditingController();
  final _apellidoMaterno = TextEditingController();
  final _fechaNacCtrl = TextEditingController();
  String _sexo = 'HOMBRE';
  String _estadoCivil = 'SOLTERO';
  String _nacionalidad = 'MEXICANA';

  // 2. Identificación oficial
  final _curp = TextEditingController();
  final _rfc = TextEditingController();

  // 3. Contacto
  final _correo = TextEditingController();
  final _telMovil = TextEditingController();
  final _telAlterno = TextEditingController();
  _CorreoEstado _correoEstado = _CorreoEstado.idle;
  String? _correoCheckMensaje;
  Timer? _correoCheckTimer;
  int _correoCheckSeq = 0;

  // 4. Información laboral
  List<OpcionCatalogo> _ocupaciones = const [];
  List<OpcionCatalogo> _puestos = const [];
  List<RangoSalarial> _rangos = const [];
  int? _ocupacionId;
  int? _puestoId;
  int? _rangoSalarialId;
  bool _cargandoCatalogos = true;
  String? _errorCatalogos;
  final _empresa = TextEditingController();

  // 5. Domicilio
  final _cp = TextEditingController();
  List<String> _colonias = const [];
  String? _colonia;
  final _municipio = TextEditingController();
  final _estado = TextEditingController();
  final _calle = TextEditingController();
  final _numExt = TextEditingController();
  final _numInt = TextEditingController();
  bool _cpCargando = false;
  String? _cpMensaje;
  bool _cpValido = false;
  String _ultimoCpConsultado = '';

  // 6. Credenciales
  final _password = TextEditingController();
  final _confirmPassword = TextEditingController();
  bool _verPass = false;

  // Estado envío
  bool _enviando = false;
  String? _errorGlobal;
  Map<String, String> _erroresServidor = {};

  @override
  void initState() {
    super.initState();
    _cargarCatalogos();
  }

  @override
  void dispose() {
    _correoCheckTimer?.cancel();
    _nombre.dispose();
    _segundoNombre.dispose();
    _apellidoPaterno.dispose();
    _apellidoMaterno.dispose();
    _fechaNacCtrl.dispose();
    _curp.dispose();
    _rfc.dispose();
    _correo.dispose();
    _telMovil.dispose();
    _telAlterno.dispose();
    _empresa.dispose();
    _cp.dispose();
    _municipio.dispose();
    _estado.dispose();
    _calle.dispose();
    _numExt.dispose();
    _numInt.dispose();
    _password.dispose();
    _confirmPassword.dispose();
    super.dispose();
  }

  Future<void> _cargarCatalogos() async {
    setState(() {
      _cargandoCatalogos = true;
      _errorCatalogos = null;
    });
    try {
      final ds = ref.read(registroDataSourceProvider);
      final res = await Future.wait([
        ds.obtenerOcupaciones(),
        ds.obtenerPuestos(),
        ds.obtenerRangosSalariales(),
      ]);
      if (!mounted) return;
      final ocup = res[0] as List<OpcionCatalogo>;
      final pues = res[1] as List<OpcionCatalogo>;
      final rang = res[2] as List<RangoSalarial>;
      setState(() {
        _ocupaciones = ocup;
        _puestos = pues;
        _rangos = rang;
        _ocupacionId ??= ocup.isNotEmpty ? ocup.first.id : null;
        _puestoId ??= pues.isNotEmpty ? pues.first.id : null;
        _rangoSalarialId ??= rang.isNotEmpty ? rang.first.id : null;
        _cargandoCatalogos = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _cargandoCatalogos = false;
        _errorCatalogos =
            'No se pudieron cargar los catálogos laborales. Revisa tu conexión.';
      });
    }
  }

  void _onCambioCorreo(String valor) {
    setState(() {
      _limpiarErrorServidor('correo');
      _correoEstado = _CorreoEstado.idle;
      _correoCheckMensaje = null;
    });
    _correoCheckTimer?.cancel();
    final limpio = valor.trim();
    if (limpio.isEmpty || Validadores.correo(limpio) != null) return;
    _correoCheckTimer =
        Timer(const Duration(milliseconds: 500), () => _verificarCorreo(limpio));
  }

  Future<void> _verificarCorreo(String correo) async {
    final seq = ++_correoCheckSeq;
    setState(() => _correoEstado = _CorreoEstado.checking);
    try {
      final disponible =
          await ref.read(registroDataSourceProvider).correoDisponible(correo);
      if (!mounted || seq != _correoCheckSeq) return;
      setState(() {
        _correoEstado =
            disponible ? _CorreoEstado.available : _CorreoEstado.taken;
        _correoCheckMensaje = disponible
            ? 'El correo está disponible.'
            : 'Este correo ya está registrado.';
      });
    } catch (_) {
      if (!mounted || seq != _correoCheckSeq) return;
      setState(() {
        _correoEstado = _CorreoEstado.error;
        _correoCheckMensaje = 'No se pudo verificar el correo. Reintenta.';
      });
    }
  }

  Future<void> _consultarCp(String cpValor) async {
    if (cpValor.length != 5 || !RegExp(r'^\d{5}$').hasMatch(cpValor)) return;
    if (_cpCargando && _ultimoCpConsultado == cpValor) return;

    setState(() {
      _ultimoCpConsultado = cpValor;
      _cpCargando = true;
      _cpMensaje = null;
      _cpValido = false;
    });

    try {
      final info = await ref
          .read(registroDataSourceProvider)
          .consultarCodigoPostal(cpValor);
      if (!mounted || _cp.text.trim() != cpValor) return;
      setState(() {
        _colonias = info.colonias;
        _colonia = info.colonias.isNotEmpty ? info.colonias.first : null;
        _municipio.text = info.municipio;
        _estado.text = info.estado;
        _cpValido = info.colonias.isNotEmpty;
        _cpCargando = false;
        _cpMensaje = info.colonias.isNotEmpty
            ? 'CP $cpValor: ${info.municipio}, ${info.estado} (${info.colonias.length} colonias)'
            : 'El CP $cpValor no tiene colonias registradas.';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _colonias = const [];
        _colonia = null;
        _municipio.clear();
        _estado.clear();
        _cpValido = false;
        _cpCargando = false;
        _cpMensaje = mensajeDeError(e);
      });
    }
  }

  Future<void> _seleccionarFecha() async {
    final ahora = DateTime.now();
    final inicial = DateTime.tryParse(_fechaNacCtrl.text) ??
        DateTime(ahora.year - 20, ahora.month, ahora.day);
    final elegida = await showDatePicker(
      context: context,
      initialDate: inicial.isBefore(ahora) ? inicial : DateTime(ahora.year - 20),
      firstDate: DateTime(1920),
      lastDate: ahora,
      helpText: 'Fecha de nacimiento',
    );
    if (elegida != null) {
      setState(() {
        _fechaNacCtrl.text = DateFormat('yyyy-MM-dd').format(elegida);
        _erroresServidor.remove('fechaNacimiento');
      });
    }
  }

  void _limpiarErrorServidor(String campo) {
    if (_erroresServidor.containsKey(campo)) {
      _erroresServidor.remove(campo);
    }
  }

  String? _errorCampo(String campo, String? errorCliente, String valorActual) {
    if (_erroresServidor[campo] != null) return _erroresServidor[campo];
    if (valorActual.isEmpty) return _mostrarErroresPaso ? errorCliente : null;
    return errorCliente;
  }

  /// Un campo se habilita solo si el anterior está lleno y sin errores.
  bool _ok(Map<String, String?> errores, String campo, String texto) =>
      texto.trim().isNotEmpty && errores[campo] == null;

  Map<String, String?> _evaluarErroresCliente() {
    return {
      'nombre': Validadores.nombreCampo(_nombre.text,
          etiqueta: 'El nombre', obligatorio: true),
      'segundoNombre': Validadores.nombreCampo(_segundoNombre.text,
          etiqueta: 'El segundo nombre', obligatorio: false),
      'apellidoPaterno': Validadores.nombreCampo(_apellidoPaterno.text,
          etiqueta: 'El apellido paterno', obligatorio: true),
      'apellidoMaterno': Validadores.nombreCampo(_apellidoMaterno.text,
          etiqueta: 'El apellido materno', obligatorio: true),
      'fechaNacimiento': Validadores.mayoriaEdad(_fechaNacCtrl.text),
      'curp': Validadores.curp(_curp.text, obligatorio: true),
      'rfc': Validadores.rfc(_rfc.text, obligatorio: true),
      'correo': Validadores.correo(_correo.text, obligatorio: true),
      'telefonoMovil': Validadores.telefono(_telMovil.text,
          obligatorio: true, etiqueta: 'El teléfono móvil'),
      'telefonoAlterno': Validadores.telefono(_telAlterno.text,
          obligatorio: false, etiqueta: 'El teléfono alterno'),
      'ocupacionId':
          _ocupacionId == null ? 'Selecciona una ocupación.' : null,
      'puestoId': _puestoId == null ? 'Selecciona un puesto.' : null,
      'rangoSalarialId':
          _rangoSalarialId == null ? 'Selecciona un rango salarial.' : null,
      'empresa': Validadores.textoLibre(_empresa.text,
          etiqueta: 'La empresa', max: 100, obligatorio: false),
      'cp': Validadores.cp(_cp.text),
      'colonia': (_colonia == null || _colonia!.isEmpty || !_cpValido)
          ? 'Selecciona una colonia válida del CP.'
          : null,
      'calle': Validadores.textoLibre(_calle.text,
          etiqueta: 'La calle', max: 100, obligatorio: true),
      'numeroExterior': Validadores.numeroExterior(_numExt.text),
      'numeroInterior': Validadores.numeroInterior(_numInt.text),
    };
  }

  bool _pasoValido(int indice) {
    final errores = _evaluarErroresCliente();
    bool sinErrores(List<String> campos) =>
        campos.every((k) => errores[k] == null);
    switch (indice) {
      case 0:
        return sinErrores(_camposPorPaso[0]!);
      case 1:
        return sinErrores(_camposPorPaso[1]!);
      case 2:
        if (_correoEstado == _CorreoEstado.checking ||
            _correoEstado == _CorreoEstado.taken) {
          return false;
        }
        return sinErrores(_camposPorPaso[2]!);
      case 3:
        if (_cargandoCatalogos || _errorCatalogos != null) return false;
        return sinErrores(_camposPorPaso[3]!);
      case 4:
        return sinErrores(_camposPorPaso[4]!);
      case 5:
        final pwdEval =
            Validadores.evaluarPassword(_password.text, _confirmPassword.text);
        return pwdEval.allValid;
      default:
        return false;
    }
  }

  void _siguientePaso() {
    if (_pasoValido(_pasoActual)) {
      setState(() {
        _mostrarErroresPaso = false;
        _pasoActual += 1;
      });
    } else {
      setState(() => _mostrarErroresPaso = true);
    }
  }

  void _pasoAnterior() {
    setState(() {
      _mostrarErroresPaso = false;
      _pasoActual -= 1;
    });
  }

  Future<void> _intentarRegistrar() async {
    if (!_pasoValido(5)) {
      setState(() => _mostrarErroresPaso = true);
      return;
    }
    await _registrar();
  }

  Future<void> _registrar() async {
    setState(() {
      _enviando = true;
      _errorGlobal = null;
      _erroresServidor = {};
    });

    final correoNorm = _correo.text.trim().toLowerCase();
    final payload = <String, dynamic>{
      'nombre': _nombre.text,
      'segundoNombre':
          _segundoNombre.text.trim().isNotEmpty ? _segundoNombre.text : null,
      'apellidoPaterno': _apellidoPaterno.text,
      'apellidoMaterno': _apellidoMaterno.text,
      'curp': _curp.text.trim().toUpperCase(),
      'rfc': _rfc.text.trim().toUpperCase(),
      'fechaNacimiento': _fechaNacCtrl.text.trim(),
      'sexo': _sexo,
      'nacionalidad': _nacionalidad,
      'estadoCivil': _estadoCivil,
      'correo': correoNorm,
      'telefonoMovil': _telMovil.text.trim(),
      'telefonoAlterno':
          _telAlterno.text.trim().isNotEmpty ? _telAlterno.text.trim() : null,
      'ocupacionId': _ocupacionId,
      'puestoId': _puestoId,
      'rangoSalarialId': _rangoSalarialId,
      'empresa':
          _empresa.text.trim().isNotEmpty ? _empresa.text.trim() : null,
      'cp': _cp.text.trim(),
      'colonia': _colonia,
      'municipio':
          _municipio.text.trim().isNotEmpty ? _municipio.text.trim() : null,
      'estado': _estado.text.trim().isNotEmpty ? _estado.text.trim() : null,
      'pais': 'MEXICO',
      'calle': _calle.text.trim(),
      'numeroExterior': _numExt.text.trim(),
      'numeroInterior':
          _numInt.text.trim().isNotEmpty ? _numInt.text.trim() : null,
      'password': _password.text,
    };

    try {
      final res =
          await ref.read(registroDataSourceProvider).registrarCliente(payload);
      if (!mounted) return;
      Navigator.of(context).pop(RegistroResultado(
        clienteId: res.clienteId,
        nombreCompleto: res.nombreCompleto,
        numeroCuenta: res.numeroCuenta,
        correo: res.correo ?? correoNorm,
        mensaje: res.mensaje,
      ));
    } catch (e) {
      if (!mounted) return;
      final mapa = erroresDeCampo(e);
      setState(() {
        _erroresServidor = Map<String, String>.from(mapa);
        _errorGlobal = mensajeDeError(e);
      });
      final entradaConError = _camposPorPaso.entries.firstWhere(
        (en) => en.value.any(mapa.containsKey),
        orElse: () => const MapEntry(-1, []),
      );
      if (entradaConError.key != -1 && entradaConError.key != _pasoActual) {
        setState(() => _pasoActual = entradaConError.key);
      }
    } finally {
      if (mounted) setState(() => _enviando = false);
    }
  }

  Widget _seccionCard({
    required String numero,
    required String titulo,
    required IconData icono,
    required List<Widget> children,
  }) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 32,
                  height: 32,
                  decoration: BoxDecoration(
                    color: AppColors.primarySoft,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(icono, size: 18, color: AppColors.primary),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    '$numero. $titulo',
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                      color: AppColors.textPrimary,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            ...children,
          ],
        ),
      ),
    );
  }

  Widget _progresoPaso() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Paso ${_pasoActual + 1} de ${_tituloPorPaso.length}',
              style: const TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: AppColors.textSecondary,
              ),
            ),
            Text(
              _tituloPorPaso[_pasoActual],
              style: const TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: AppColors.primary,
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        ClipRRect(
          borderRadius: BorderRadius.circular(999),
          child: LinearProgressIndicator(
            value: (_pasoActual + 1) / _tituloPorPaso.length,
            minHeight: 8,
            backgroundColor: AppColors.border,
            valueColor: const AlwaysStoppedAnimation<Color>(AppColors.primary),
          ),
        ),
      ],
    );
  }

  Widget _construirPasoActual(Map<String, String?> errores) {
    switch (_pasoActual) {
      case 0:
        return _pasoPersonal(errores);
      case 1:
        return _pasoIdentificacion(errores);
      case 2:
        return _pasoContacto(errores);
      case 3:
        return _pasoLaboral(errores);
      case 4:
        return _pasoDomicilio(errores);
      default:
        return _pasoAcceso();
    }
  }

  Widget _pasoPersonal(Map<String, String?> errores) {
    return _seccionCard(
      numero: '1',
      titulo: 'Datos personales',
      icono: Icons.person_outline,
      children: [
        TextFormField(
          controller: _nombre,
          inputFormatters: [
            FilteringTextInputFormatter.allow(
                RegExp(r'[A-Za-zÁÉÍÓÚÜáéíóúüÑñ ]')),
            LengthLimitingTextInputFormatter(60),
          ],
          textCapitalization: TextCapitalization.words,
          onChanged: (_) => setState(() => _limpiarErrorServidor('nombre')),
          decoration: InputDecoration(
            labelText: 'Primer nombre *',
            hintText: 'Ej. María',
            errorText:
                _errorCampo('nombre', errores['nombre'], _nombre.text),
          ),
        ),
        const SizedBox(height: 12),
        TextFormField(
          controller: _segundoNombre,
          enabled: _ok(errores, 'nombre', _nombre.text),
          inputFormatters: [
            FilteringTextInputFormatter.allow(
                RegExp(r'[A-Za-zÁÉÍÓÚÜáéíóúüÑñ ]')),
            LengthLimitingTextInputFormatter(60),
          ],
          textCapitalization: TextCapitalization.words,
          onChanged: (_) =>
              setState(() => _limpiarErrorServidor('segundoNombre')),
          decoration: InputDecoration(
            labelText: 'Segundo nombre (opcional)',
            hintText: 'Opcional',
            errorText: _errorCampo('segundoNombre',
                errores['segundoNombre'], _segundoNombre.text),
          ),
        ),
        const SizedBox(height: 12),
        TextFormField(
          controller: _apellidoPaterno,
          enabled: _ok(errores, 'nombre', _nombre.text),
          inputFormatters: [
            FilteringTextInputFormatter.allow(
                RegExp(r'[A-Za-zÁÉÍÓÚÜáéíóúüÑñ ]')),
            LengthLimitingTextInputFormatter(60),
          ],
          textCapitalization: TextCapitalization.words,
          onChanged: (_) =>
              setState(() => _limpiarErrorServidor('apellidoPaterno')),
          decoration: InputDecoration(
            labelText: 'Apellido paterno *',
            hintText: 'Ej. González',
            errorText: _errorCampo('apellidoPaterno',
                errores['apellidoPaterno'], _apellidoPaterno.text),
          ),
        ),
        const SizedBox(height: 12),
        TextFormField(
          controller: _apellidoMaterno,
          enabled: _ok(errores, 'apellidoPaterno', _apellidoPaterno.text),
          inputFormatters: [
            FilteringTextInputFormatter.allow(
                RegExp(r'[A-Za-zÁÉÍÓÚÜáéíóúüÑñ ]')),
            LengthLimitingTextInputFormatter(60),
          ],
          textCapitalization: TextCapitalization.words,
          onChanged: (_) =>
              setState(() => _limpiarErrorServidor('apellidoMaterno')),
          decoration: InputDecoration(
            labelText: 'Apellido materno *',
            hintText: 'Ej. López',
            errorText: _errorCampo('apellidoMaterno',
                errores['apellidoMaterno'], _apellidoMaterno.text),
          ),
        ),
        const SizedBox(height: 12),
        TextFormField(
          controller: _fechaNacCtrl,
          enabled: _ok(errores, 'apellidoMaterno', _apellidoMaterno.text),
          readOnly: true,
          onTap: _seleccionarFecha,
          decoration: InputDecoration(
            labelText: 'Fecha de nacimiento * (Mayor de 18 años)',
            hintText: 'AAAA-MM-DD',
            suffixIcon: const Icon(Icons.calendar_today_outlined),
            errorText: _errorCampo('fechaNacimiento',
                errores['fechaNacimiento'], _fechaNacCtrl.text),
          ),
        ),
        const SizedBox(height: 12),
        DropdownButtonFormField<String>(
          initialValue: _sexo,
          decoration: const InputDecoration(labelText: 'Sexo *'),
          items: const [
            DropdownMenuItem(value: 'HOMBRE', child: Text('Hombre (H)')),
            DropdownMenuItem(value: 'MUJER', child: Text('Mujer (M)')),
          ],
          onChanged: (v) {
            if (v != null) setState(() => _sexo = v);
          },
        ),
        const SizedBox(height: 12),
        DropdownButtonFormField<String>(
          initialValue: _estadoCivil,
          decoration: const InputDecoration(labelText: 'Estado civil *'),
          items: const [
            DropdownMenuItem(value: 'SOLTERO', child: Text('Soltero(a)')),
            DropdownMenuItem(value: 'CASADO', child: Text('Casado(a)')),
            DropdownMenuItem(
                value: 'DIVORCIADO', child: Text('Divorciado(a)')),
            DropdownMenuItem(value: 'VIUDO', child: Text('Viudo(a)')),
            DropdownMenuItem(value: 'UNION_LIBRE', child: Text('Unión libre')),
          ],
          onChanged: (v) {
            if (v != null) setState(() => _estadoCivil = v);
          },
        ),
        const SizedBox(height: 12),
        DropdownButtonFormField<String>(
          initialValue: _nacionalidad,
          decoration: const InputDecoration(labelText: 'Nacionalidad *'),
          items: const [
            DropdownMenuItem(value: 'MEXICANA', child: Text('Mexicana')),
          ],
          onChanged: (v) {
            if (v != null) setState(() => _nacionalidad = v);
          },
        ),
      ],
    );
  }

  Widget _pasoIdentificacion(Map<String, String?> errores) {
    return _seccionCard(
      numero: '2',
      titulo: 'Identificación oficial',
      icono: Icons.badge_outlined,
      children: [
        TextFormField(
          controller: _curp,
          inputFormatters: [
            _UpperCaseFormatter(),
            LengthLimitingTextInputFormatter(18),
          ],
          onChanged: (_) => setState(() => _limpiarErrorServidor('curp')),
          decoration: InputDecoration(
            labelText: 'CURP (18 caracteres) *',
            hintText: 'AAAA000000HDFRRR00',
            counterText: '${_curp.text.length}/18',
            errorText: _errorCampo('curp', errores['curp'], _curp.text),
          ),
        ),
        const SizedBox(height: 12),
        TextFormField(
          controller: _rfc,
          enabled: _ok(errores, 'curp', _curp.text),
          inputFormatters: [
            _UpperCaseFormatter(),
            LengthLimitingTextInputFormatter(13),
          ],
          onChanged: (_) => setState(() => _limpiarErrorServidor('rfc')),
          decoration: InputDecoration(
            labelText: 'RFC (12 o 13 caracteres) *',
            hintText: 'AAAA000000XXX',
            counterText: '${_rfc.text.length}/13',
            errorText: _errorCampo('rfc', errores['rfc'], _rfc.text),
          ),
        ),
      ],
    );
  }

  Widget _pasoContacto(Map<String, String?> errores) {
    Color colorEstadoCorreo() {
      switch (_correoEstado) {
        case _CorreoEstado.available:
          return AppColors.success;
        case _CorreoEstado.taken:
        case _CorreoEstado.error:
          return AppColors.error;
        default:
          return AppColors.textSecondary;
      }
    }

    return _seccionCard(
      numero: '3',
      titulo: 'Contacto',
      icono: Icons.contact_mail_outlined,
      children: [
        TextFormField(
          controller: _correo,
          keyboardType: TextInputType.emailAddress,
          inputFormatters: [LengthLimitingTextInputFormatter(100)],
          onChanged: _onCambioCorreo,
          decoration: InputDecoration(
            labelText: 'Correo electrónico *',
            hintText: 'correo@ejemplo.com',
            errorText:
                _errorCampo('correo', errores['correo'], _correo.text),
            suffixIcon: _correoEstado == _CorreoEstado.checking
                ? const Padding(
                    padding: EdgeInsets.all(14),
                    child: SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    ),
                  )
                : _correoEstado == _CorreoEstado.available
                    ? const Icon(Icons.check_circle_outline,
                        color: AppColors.success)
                    : (_correoEstado == _CorreoEstado.taken ||
                            _correoEstado == _CorreoEstado.error)
                        ? const Icon(Icons.error_outline,
                            color: AppColors.error)
                        : null,
          ),
        ),
        if (_correoCheckMensaje != null) ...[
          const SizedBox(height: 6),
          Text(
            _correoCheckMensaje!,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w500,
              color: colorEstadoCorreo(),
            ),
          ),
        ],
        const SizedBox(height: 12),
        TextFormField(
          controller: _telMovil,
          enabled: _ok(errores, 'correo', _correo.text),
          keyboardType: TextInputType.phone,
          inputFormatters: [
            FilteringTextInputFormatter.digitsOnly,
            LengthLimitingTextInputFormatter(10),
          ],
          onChanged: (_) =>
              setState(() => _limpiarErrorServidor('telefonoMovil')),
          decoration: InputDecoration(
            labelText: 'Teléfono móvil (10 dígitos) *',
            hintText: '5512345678',
            counterText: '${_telMovil.text.length}/10',
            errorText: _errorCampo('telefonoMovil',
                errores['telefonoMovil'], _telMovil.text),
          ),
        ),
        const SizedBox(height: 12),
        TextFormField(
          controller: _telAlterno,
          enabled: _ok(errores, 'telefonoMovil', _telMovil.text),
          keyboardType: TextInputType.phone,
          inputFormatters: [
            FilteringTextInputFormatter.digitsOnly,
            LengthLimitingTextInputFormatter(10),
          ],
          onChanged: (_) =>
              setState(() => _limpiarErrorServidor('telefonoAlterno')),
          decoration: InputDecoration(
            labelText: 'Teléfono alterno (opcional)',
            hintText: 'Opcional 10 dígitos',
            errorText: _errorCampo('telefonoAlterno',
                errores['telefonoAlterno'], _telAlterno.text),
          ),
        ),
      ],
    );
  }

  Widget _pasoLaboral(Map<String, String?> errores) {
    return _seccionCard(
      numero: '4',
      titulo: 'Información laboral',
      icono: Icons.work_outline,
      children: [
        if (_cargandoCatalogos) ...[
          const LinearProgressIndicator(),
          const SizedBox(height: 8),
          const Text(
            'Cargando catálogos...',
            style: TextStyle(fontSize: 12.5, color: AppColors.textSecondary),
          ),
        ] else if (_errorCatalogos != null) ...[
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: AppColors.errorSoft,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(_errorCatalogos!,
                    style:
                        const TextStyle(color: AppColors.error, fontSize: 13)),
                const SizedBox(height: 8),
                OutlinedButton.icon(
                  onPressed: _cargarCatalogos,
                  icon: const Icon(Icons.refresh, size: 18),
                  label: const Text('Reintentar'),
                ),
              ],
            ),
          ),
        ] else ...[
          DropdownButtonFormField<int>(
            initialValue: _ocupacionId,
            isExpanded: true,
            decoration: InputDecoration(
              labelText: 'Ocupación *',
              errorText: _erroresServidor['ocupacionId'],
            ),
            items: _ocupaciones
                .map((o) => DropdownMenuItem(value: o.id, child: Text(o.nombre)))
                .toList(),
            onChanged: (v) => setState(() {
              _ocupacionId = v;
              _limpiarErrorServidor('ocupacionId');
            }),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<int>(
            initialValue: _puestoId,
            isExpanded: true,
            decoration: InputDecoration(
              labelText: 'Puesto *',
              errorText: _erroresServidor['puestoId'],
            ),
            items: _puestos
                .map((p) => DropdownMenuItem(value: p.id, child: Text(p.nombre)))
                .toList(),
            onChanged: (v) => setState(() {
              _puestoId = v;
              _limpiarErrorServidor('puestoId');
            }),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<int>(
            initialValue: _rangoSalarialId,
            isExpanded: true,
            decoration: InputDecoration(
              labelText: 'Rango salarial mensual *',
              errorText: _erroresServidor['rangoSalarialId'],
            ),
            items: _rangos
                .map((r) => DropdownMenuItem(value: r.id, child: Text(r.etiqueta)))
                .toList(),
            onChanged: (v) => setState(() {
              _rangoSalarialId = v;
              _limpiarErrorServidor('rangoSalarialId');
            }),
          ),
        ],
        const SizedBox(height: 12),
        TextFormField(
          controller: _empresa,
          inputFormatters: [LengthLimitingTextInputFormatter(100)],
          onChanged: (_) => setState(() => _limpiarErrorServidor('empresa')),
          decoration: InputDecoration(
            labelText: 'Empresa (opcional)',
            hintText: 'Opcional',
            errorText:
                _errorCampo('empresa', errores['empresa'], _empresa.text),
          ),
        ),
      ],
    );
  }

  Widget _pasoDomicilio(Map<String, String?> errores) {
    return _seccionCard(
      numero: '5',
      titulo: 'Domicilio',
      icono: Icons.location_on_outlined,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: TextFormField(
                controller: _cp,
                keyboardType: TextInputType.number,
                inputFormatters: [
                  FilteringTextInputFormatter.digitsOnly,
                  LengthLimitingTextInputFormatter(5),
                ],
                onChanged: (v) {
                  setState(() {
                    _limpiarErrorServidor('cp');
                    if (v.length < 5) {
                      _colonias = const [];
                      _colonia = null;
                      _municipio.clear();
                      _estado.clear();
                      _cpValido = false;
                      _cpMensaje = null;
                      _ultimoCpConsultado = '';
                    }
                  });
                  if (v.length == 5) {
                    _consultarCp(v);
                  }
                },
                decoration: InputDecoration(
                  labelText: 'Código Postal (5 dígitos) *',
                  hintText: '06700',
                  counterText: '${_cp.text.length}/5',
                  errorText: _errorCampo('cp', errores['cp'], _cp.text),
                ),
              ),
            ),
            const SizedBox(width: 10),
            SizedBox(
              width: 112,
              height: 52,
              child: OutlinedButton(
                onPressed: _cpCargando || _cp.text.length != 5
                    ? null
                    : () => _consultarCp(_cp.text),
                child: _cpCargando
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const Text('Buscar CP'),
              ),
            ),
          ],
        ),
        if (_cpMensaje != null) ...[
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
            decoration: BoxDecoration(
              color: _cpValido ? AppColors.successSoft : AppColors.errorSoft,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Row(
              children: [
                Icon(
                  _cpValido
                      ? Icons.check_circle_outline
                      : Icons.error_outline,
                  size: 16,
                  color: _cpValido ? AppColors.success : AppColors.error,
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    _cpMensaje!,
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w500,
                      color: _cpValido ? AppColors.success : AppColors.error,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: 12),
        DropdownButtonFormField<String>(
          key: ValueKey('colonia-$_ultimoCpConsultado-${_colonias.length}'),
          initialValue: _colonias.contains(_colonia) ? _colonia : null,
          isExpanded: true,
          decoration: InputDecoration(
            labelText: 'Colonia *',
            hintText: _colonias.isEmpty
                ? 'Ingresa primero un CP válido'
                : 'Selecciona una colonia',
            errorText: _erroresServidor['colonia'],
          ),
          items: _colonias
              .map((c) => DropdownMenuItem(value: c, child: Text(c)))
              .toList(),
          onChanged: _colonias.isEmpty
              ? null
              : (v) => setState(() {
                    _colonia = v;
                    _limpiarErrorServidor('colonia');
                  }),
        ),
        const SizedBox(height: 12),
        TextFormField(
          controller: _municipio,
          readOnly: true,
          decoration: const InputDecoration(
            labelText: 'Municipio / Alcaldía',
            hintText: 'Autocompletado por código postal',
          ),
        ),
        const SizedBox(height: 12),
        TextFormField(
          controller: _estado,
          readOnly: true,
          decoration: const InputDecoration(
            labelText: 'Estado',
            hintText: 'Autocompletado por código postal',
          ),
        ),
        const SizedBox(height: 12),
        TextFormField(
          controller: _calle,
          enabled: _colonia != null && _colonia!.isNotEmpty,
          inputFormatters: [LengthLimitingTextInputFormatter(100)],
          onChanged: (_) => setState(() => _limpiarErrorServidor('calle')),
          decoration: InputDecoration(
            labelText: 'Calle *',
            hintText: 'Av. Insurgentes Sur',
            errorText: _errorCampo('calle', errores['calle'], _calle.text),
          ),
        ),
        const SizedBox(height: 12),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: TextFormField(
                controller: _numExt,
                enabled: _ok(errores, 'calle', _calle.text),
                inputFormatters: [
                  FilteringTextInputFormatter.allow(RegExp(r'[A-Za-z0-9/-]')),
                  _UpperCaseFormatter(),
                  LengthLimitingTextInputFormatter(10),
                ],
                onChanged: (_) =>
                    setState(() => _limpiarErrorServidor('numeroExterior')),
                decoration: InputDecoration(
                  labelText: 'Núm. exterior *',
                  hintText: '123, 45-B o S/N',
                  errorText: _errorCampo('numeroExterior',
                      errores['numeroExterior'], _numExt.text),
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: TextFormField(
                controller: _numInt,
                enabled: _ok(errores, 'numeroExterior', _numExt.text),
                inputFormatters: [
                  FilteringTextInputFormatter.allow(RegExp(r'[A-Za-z0-9/-]')),
                  _UpperCaseFormatter(),
                  LengthLimitingTextInputFormatter(10),
                ],
                onChanged: (_) =>
                    setState(() => _limpiarErrorServidor('numeroInterior')),
                decoration: InputDecoration(
                  labelText: 'Núm. interior',
                  hintText: 'Opcional',
                  errorText: _errorCampo('numeroInterior',
                      errores['numeroInterior'], _numInt.text),
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _pasoAcceso() {
    final pwdEval =
        Validadores.evaluarPassword(_password.text, _confirmPassword.text);
    return _seccionCard(
      numero: '6',
      titulo: 'Credenciales de acceso',
      icono: Icons.lock_outline,
      children: [
        TextFormField(
          controller: _password,
          obscureText: !_verPass,
          onChanged: (_) => setState(() => _limpiarErrorServidor('password')),
          decoration: InputDecoration(
            labelText: 'Contraseña *',
            errorText: _erroresServidor['password'],
            suffixIcon: IconButton(
              icon: Icon(_verPass
                  ? Icons.visibility_off_outlined
                  : Icons.visibility_outlined),
              onPressed: () => setState(() => _verPass = !_verPass),
            ),
          ),
        ),
        const SizedBox(height: 12),
        TextFormField(
          controller: _confirmPassword,
          obscureText: !_verPass,
          onChanged: (_) => setState(() {}),
          decoration: const InputDecoration(
            labelText: 'Confirmar contraseña *',
          ),
        ),
        const SizedBox(height: 12),
        PasswordChecklistWidget(checks: pwdEval.checks),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final errores = _evaluarErroresCliente();
    final esUltimoPaso = _pasoActual == _tituloPorPaso.length - 1;

    return Scaffold(
      appBar: AppBar(title: const Text('Registro de cliente')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _progresoPaso(),
              const SizedBox(height: 16),
              if (_errorGlobal != null) ...[
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.errorSoft,
                    borderRadius: BorderRadius.circular(12),
                    border:
                        Border.all(color: AppColors.error.withValues(alpha: 0.4)),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.error_outline,
                          color: AppColors.error, size: 20),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          _errorGlobal!,
                          style: const TextStyle(
                            color: AppColors.error,
                            fontSize: 13,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
              ],
              _construirPasoActual(errores),
              const SizedBox(height: 20),
              Row(
                children: [
                  if (_pasoActual > 0) ...[
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: _enviando ? null : _pasoAnterior,
                        icon: const Icon(Icons.arrow_back, size: 18),
                        label: const Text('Atrás'),
                      ),
                    ),
                    const SizedBox(width: 12),
                  ],
                  Expanded(
                    flex: 2,
                    child: ElevatedButton(
                      onPressed: _enviando
                          ? null
                          : (esUltimoPaso ? _intentarRegistrar : _siguientePaso),
                      child: _enviando
                          ? const SizedBox(
                              width: 22,
                              height: 22,
                              child: CircularProgressIndicator(
                                strokeWidth: 2.5,
                                color: Colors.white,
                              ),
                            )
                          : Text(esUltimoPaso ? 'Registrarme' : 'Continuar'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              if (_pasoActual == 0)
                TextButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('¿Ya tienes cuenta? Inicia sesión aquí'),
                ),
              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }
}
