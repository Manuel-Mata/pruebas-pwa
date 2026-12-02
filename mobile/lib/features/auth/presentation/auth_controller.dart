import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/providers.dart';
import '../../../core/error/failure.dart';
import '../../../core/storage/secure_store.dart';
import '../../../core/utils/jwt.dart';
import '../data/auth_remote_datasource.dart';
import '../data/auth_repository_impl.dart';
import '../domain/auth_repository.dart';
import 'biometric_service.dart';

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  final dio = ref.watch(dioProvider);
  final store = ref.watch(secureStoreProvider);
  return AuthRepositoryImpl(AuthRemoteDataSource(dio), store);
});

final biometricServiceProvider =
    Provider<BiometricService>((ref) => BiometricService());

enum AuthFase {
  iniciando,
  inicial,
  cargando,
  otpRequerido,
  bloqueadoBiometria,
  autenticado,
  error
}

class AuthState {
  final AuthFase fase;
  final String correo;
  final String? mensaje;
  final bool puedeUsarHuella;
  final String correoGuardado;
  final bool sugerirActivarHuella;
  final String metodoOtp;

  const AuthState({
    this.fase = AuthFase.iniciando,
    this.correo = '',
    this.mensaje,
    this.puedeUsarHuella = false,
    this.correoGuardado = '',
    this.sugerirActivarHuella = false,
    this.metodoOtp = 'EMAIL',
  });

  AuthState copy({
    AuthFase? fase,
    String? correo,
    String? mensaje,
    bool? puedeUsarHuella,
    String? correoGuardado,
    bool? sugerirActivarHuella,
    String? metodoOtp,
  }) =>
      AuthState(
        fase: fase ?? this.fase,
        correo: correo ?? this.correo,
        mensaje: mensaje,
        puedeUsarHuella: puedeUsarHuella ?? this.puedeUsarHuella,
        correoGuardado: correoGuardado ?? this.correoGuardado,
        sugerirActivarHuella:
            sugerirActivarHuella ?? this.sugerirActivarHuella,
        metodoOtp: metodoOtp ?? this.metodoOtp,
      );
}

class AuthController extends StateNotifier<AuthState> {
  final AuthRepository repo;
  final BiometricService biometrics;
  final SecureStore store;

  AuthController(this.repo, this.biometrics, this.store)
      : super(const AuthState(fase: AuthFase.iniciando));

  Future<bool> _huellaListaParaLogin() async {
    final bioOn = await store.biometricOn();
    if (!bioOn) return false;
    final bioDisp = await biometrics.disponible();
    if (!bioDisp) return false;
    final bioToken = await store.readBiometricToken();
    return bioToken != null && jwtVigente(bioToken);
  }

  Future<void> iniciar() async {
    final vigente = await repo.haySesionVigente();
    final bioOn = await store.biometricOn();
    final savedEmail = await store.readEmail() ?? '';

    if (vigente) {
      final tokenActual = await store.readToken();
      if (bioOn && tokenActual != null) {
        await store.enableBiometricWithToken(tokenActual, savedEmail);
      }
      state = state.copy(
        fase: bioOn ? AuthFase.bloqueadoBiometria : AuthFase.autenticado,
        puedeUsarHuella: bioOn,
        correoGuardado: savedEmail,
      );
      return;
    }

    final huellaLista = await _huellaListaParaLogin();
    state = state.copy(
      fase: AuthFase.inicial,
      puedeUsarHuella: huellaLista,
      correoGuardado: savedEmail,
    );
  }

  Future<void> login(String correo, String password) async {
    state = state.copy(fase: AuthFase.cargando);
    try {
      final metodo = await repo.login(correo, password);
      state = state.copy(
          fase: AuthFase.otpRequerido, correo: correo, metodoOtp: metodo);
    } catch (e) {
      state = state.copy(fase: AuthFase.error, mensaje: mensajeDeError(e));
    }
  }

  Future<void> verifyOtp(String codigo) async {
    state = state.copy(fase: AuthFase.cargando);
    try {
      await repo.verifyOtp(state.correo, codigo);
      await store.saveEmail(state.correo);
      final bioDisp = await biometrics.disponible();
      final bioOn = await store.biometricOn();
      state = state.copy(
        fase: AuthFase.autenticado,
        correoGuardado: state.correo,
        puedeUsarHuella: bioOn,
        sugerirActivarHuella: bioDisp && !bioOn,
      );
    } catch (e) {
      state = state.copy(fase: AuthFase.error, mensaje: mensajeDeError(e));
    }
  }

  Future<void> desbloquearConBiometria() async {
    final res = await biometrics.autenticar();
    state = res.autenticado
        ? state.copy(fase: AuthFase.autenticado)
        : state.copy(
            fase: AuthFase.bloqueadoBiometria,
            mensaje:
                res.mensaje ?? 'No se pudo verificar tu huella digital.');
  }

  Future<void> loginConHuella() async {
    final bioToken = await store.readBiometricToken();
    if (bioToken == null || !jwtVigente(bioToken)) {
      await store.disableBiometric();
      state = state.copy(
        fase: AuthFase.inicial,
        puedeUsarHuella: false,
        mensaje:
            'Tu acceso rápido con huella venció. Inicia sesión con tu contraseña.',
      );
      return;
    }

    final res = await biometrics.autenticar();
    if (!res.autenticado) {
      state = state.copy(
        fase: AuthFase.inicial,
        mensaje: res.mensaje ?? 'No se pudo verificar tu huella digital.',
      );
      return;
    }

    await store.saveToken(bioToken);
    state = state.copy(
      fase: AuthFase.autenticado,
      puedeUsarHuella: true,
      sugerirActivarHuella: false,
    );
  }

  Future<BiometricResult> activarBiometriaDetalle() async {
    if (!await biometrics.disponible()) {
      return const BiometricResult(
        autenticado: false,
        mensaje:
            'Este dispositivo no tiene un lector de huella configurado.',
      );
    }
    final token = await store.readToken();
    if (token == null || !jwtVigente(token)) {
      return const BiometricResult(
        autenticado: false,
        mensaje: 'No hay una sesión activa válida para vincular la huella.',
      );
    }
    final res = await biometrics.autenticar();
    if (res.autenticado) {
      final email = state.correoGuardado.isNotEmpty
          ? state.correoGuardado
          : state.correo;
      await store.enableBiometricWithToken(token, email);
      state = state.copy(
        puedeUsarHuella: true,
        sugerirActivarHuella: false,
      );
    }
    return res;
  }

  Future<bool> activarBiometria() async {
    final res = await activarBiometriaDetalle();
    return res.autenticado;
  }

  Future<void> desactivarBiometria() async {
    await store.disableBiometric();
    state = state.copy(puedeUsarHuella: false);
  }

  void descartarSugerenciaHuella() {
    state = state.copy(sugerirActivarHuella: false);
  }

  Future<bool> biometriaDisponible() => biometrics.disponible();
  Future<bool> biometriaActivada() => store.biometricOn();

  /// Llamado por el interceptor ante un 401: la sesión terminó.
  Future<void> sesionExpirada() async {
    await store.clear();
    state = const AuthState(
      fase: AuthFase.inicial,
      mensaje:
          'Tu sesión expiró o se inició en otro dispositivo. Inicia sesión de nuevo.',
    );
  }

  void volverALogin() {
    state = AuthState(
      fase: AuthFase.inicial,
      puedeUsarHuella: state.puedeUsarHuella,
      correoGuardado: state.correoGuardado,
    );
  }

  Future<void> logout() async {
    await repo.logout();
    final huellaLista = await _huellaListaParaLogin();
    final savedEmail = await store.readEmail() ?? state.correoGuardado;
    state = AuthState(
      fase: AuthFase.inicial,
      puedeUsarHuella: huellaLista,
      correoGuardado: savedEmail,
    );
  }

  Future<void> olvidarCuenta() async {
    await store.clear();
    state = const AuthState(fase: AuthFase.inicial);
  }
}

final authControllerProvider =
    StateNotifierProvider<AuthController, AuthState>((ref) {
  return AuthController(
    ref.watch(authRepositoryProvider),
    ref.watch(biometricServiceProvider),
    ref.watch(secureStoreProvider),
  );
});
