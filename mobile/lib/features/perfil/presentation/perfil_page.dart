import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/error/failure.dart';
import '../../../core/providers.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/utils/validators.dart';
import '../../auth/presentation/auth_controller.dart';
import '../../compras/presentation/compras_providers.dart';
import '../../registro/presentation/password_checklist_widget.dart';
import '../data/perfil_remote_datasource.dart';
import '../domain/perfil_cliente.dart';
import 'totp_card.dart';

final perfilDataSourceProvider = Provider<PerfilRemoteDataSource>(
  (ref) => PerfilRemoteDataSource(ref.watch(dioProvider)),
);

final miPerfilProvider = FutureProvider.autoDispose<PerfilCliente>(
  (ref) => ref.watch(perfilDataSourceProvider).obtenerMiPerfil(),
);

class PerfilPage extends ConsumerStatefulWidget {
  const PerfilPage({super.key});

  @override
  ConsumerState<PerfilPage> createState() => _PerfilPageState();
}

class _PerfilPageState extends ConsumerState<PerfilPage> {
  bool _bioOn = false;
  bool _bioDisp = false;

  final _pwdActual = TextEditingController();
  final _pwdNueva = TextEditingController();
  final _pwdConfirm = TextEditingController();
  bool _verPwd = false;
  bool _cambiandoPwd = false;
  String? _pwdExito;
  String? _pwdError;

  @override
  void initState() {
    super.initState();
    _cargarBiometria();
  }

  @override
  void dispose() {
    _pwdActual.dispose();
    _pwdNueva.dispose();
    _pwdConfirm.dispose();
    super.dispose();
  }

  Future<void> _cargarBiometria() async {
    final c = ref.read(authControllerProvider.notifier);
    final d = await c.biometriaDisponible();
    final o = await c.biometriaActivada();
    if (mounted) {
      setState(() {
        _bioDisp = d;
        _bioOn = o;
      });
    }
  }

  Future<void> _refrescarTodo() async {
    await Future.wait([
      ref.refresh(miPerfilProvider.future),
      ref.refresh(misCuentasProvider.future),
    ]);
  }

  Future<void> _actualizarPassword() async {
    final eval =
        Validadores.evaluarPassword(_pwdNueva.text, _pwdConfirm.text);
    if (_pwdActual.text.isEmpty || !eval.allValid) return;

    setState(() {
      _cambiandoPwd = true;
      _pwdExito = null;
      _pwdError = null;
    });
    try {
      await ref.read(perfilDataSourceProvider).cambiarPassword(
            passwordActual: _pwdActual.text,
            passwordNueva: _pwdNueva.text,
          );
      if (!mounted) return;
      _pwdActual.clear();
      _pwdNueva.clear();
      _pwdConfirm.clear();
      setState(() {
        _pwdExito = 'Contraseña actualizada correctamente.';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _pwdError = mensajeDeError(e);
      });
    } finally {
      if (mounted) setState(() => _cambiandoPwd = false);
    }
  }

  Widget _datoFila(String etiqueta, String? valor) {
    final texto = (valor == null || valor.trim().isEmpty) ? '—' : valor.trim();
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Text(
              etiqueta,
              style: const TextStyle(
                fontSize: 13,
                color: AppColors.textSecondary,
              ),
            ),
          ),
          Expanded(
            child: Text(
              texto,
              style: const TextStyle(
                fontSize: 13.5,
                fontWeight: FontWeight.w600,
                color: AppColors.textPrimary,
              ),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final asyncPerfil = ref.watch(miPerfilProvider);
    final asyncCuentas = ref.watch(misCuentasProvider);
    final authCtrl = ref.read(authControllerProvider.notifier);
    final pwdEval =
        Validadores.evaluarPassword(_pwdNueva.text, _pwdConfirm.text);
    final puedeCambiarPwd =
        _pwdActual.text.isNotEmpty && pwdEval.allValid && !_cambiandoPwd;

    return RefreshIndicator(
      onRefresh: _refrescarTodo,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // 1. Datos del titular
          asyncPerfil.when(
            loading: () => const Card(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Center(child: CircularProgressIndicator()),
              ),
            ),
            error: (e, _) => Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'No se pudo cargar tu perfil',
                      style: TextStyle(
                          fontWeight: FontWeight.w700, color: AppColors.error),
                    ),
                    const SizedBox(height: 4),
                    Text(mensajeDeError(e),
                        style: const TextStyle(
                            fontSize: 13, color: AppColors.textSecondary)),
                    const SizedBox(height: 12),
                    OutlinedButton.icon(
                      onPressed: () => ref.invalidate(miPerfilProvider),
                      icon: const Icon(Icons.refresh, size: 18),
                      label: const Text('Reintentar'),
                    ),
                  ],
                ),
              ),
            ),
            data: (perfil) => Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        CircleAvatar(
                          radius: 24,
                          backgroundColor: AppColors.primarySoft,
                          child: Text(
                            perfil.nombre.isNotEmpty
                                ? perfil.nombre[0].toUpperCase()
                                : 'U',
                            style: const TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.w700,
                              color: AppColors.primary,
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                perfil.nombreCompleto,
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.textPrimary,
                                ),
                              ),
                              Text(
                                perfil.correo,
                                style: const TextStyle(
                                  fontSize: 13,
                                  color: AppColors.textSecondary,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const Divider(height: 24),
                    _datoFila('CURP', perfil.curp),
                    _datoFila('RFC', perfil.rfc),
                    _datoFila('Nacimiento', perfil.fechaNacimiento),
                    _datoFila(
                      'Teléfono',
                      perfil.telefonoAlterno != null &&
                              perfil.telefonoAlterno!.isNotEmpty
                          ? '${perfil.telefonoMovil} / ${perfil.telefonoAlterno}'
                          : perfil.telefonoMovil,
                    ),
                    _datoFila(
                      'Laboral',
                      '${perfil.ocupacion ?? '—'} · ${perfil.puesto ?? '—'}',
                    ),
                    _datoFila(
                      'Ingresos',
                      '${perfil.rangoSalarial ?? '—'}${perfil.empresa != null && perfil.empresa!.isNotEmpty ? ' · ${perfil.empresa}' : ''}',
                    ),
                    if (perfil.domicilio != null)
                      _datoFila('Domicilio', perfil.domicilio!.direccionCompleta),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: 16),

          // 2. Mis cuentas
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Mis cuentas',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 12),
                  asyncCuentas.when(
                    loading: () => const LinearProgressIndicator(),
                    error: (e, _) => Text(
                      'No se pudieron cargar tus cuentas: ${mensajeDeError(e)}',
                      style: const TextStyle(color: AppColors.error),
                    ),
                    data: (cuentas) {
                      if (cuentas.isEmpty) {
                        return const Text(
                          'No tienes cuentas registradas.',
                          style: TextStyle(color: AppColors.textSecondary),
                        );
                      }
                      return Column(
                        children: cuentas.map((c) {
                          final colorEst = AppColors.estadoColor(c.estatus);
                          final bgEst = AppColors.estadoBg(c.estatus);
                          return Container(
                            margin: const EdgeInsets.only(bottom: 10),
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: AppColors.surfaceMuted,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: AppColors.border),
                            ),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        'No. ${c.numeroCuenta}',
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w700,
                                          color: AppColors.textPrimary,
                                        ),
                                      ),
                                      const SizedBox(height: 4),
                                      Text(
                                        '\$${c.saldo.toStringAsFixed(2)} MXN',
                                        style: const TextStyle(
                                          fontSize: 18,
                                          fontWeight: FontWeight.w700,
                                          color: AppColors.primary,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 10, vertical: 4),
                                  decoration: BoxDecoration(
                                    color: bgEst,
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: Text(
                                    AppColors.estadoEtiqueta(c.estatus),
                                    style: TextStyle(
                                      color: colorEst,
                                      fontSize: 12,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          );
                        }).toList(),
                      );
                    },
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),

          // 3. Biometría
          if (_bioDisp) ...[
            Card(
              child: SwitchListTile(
                contentPadding:
                    const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                secondary: const Icon(Icons.fingerprint, color: AppColors.primary),
                title: const Text(
                  'Inicio de sesión con huella',
                  style: TextStyle(fontWeight: FontWeight.w600),
                ),
                subtitle: const Text(
                  'Permite ingresar usando tu huella digital',
                  style: TextStyle(fontSize: 12.5),
                ),
                value: _bioOn,
                onChanged: (v) async {
                  final messenger = ScaffoldMessenger.of(context);
                  if (v) {
                    final res = await authCtrl.activarBiometriaDetalle();
                    if (!mounted) return;
                    setState(() => _bioOn = res.autenticado);
                    messenger.showSnackBar(
                      SnackBar(
                        content: Text(
                          res.autenticado
                              ? 'Inicio con huella activado.'
                              : (res.mensaje ?? 'No se pudo activar la huella.'),
                        ),
                      ),
                    );
                  } else {
                    await authCtrl.desactivarBiometria();
                    if (mounted) setState(() => _bioOn = false);
                  }
                },
              ),
            ),
            const SizedBox(height: 16),
          ],

          // 3.5 Google Authenticator
          const TotpCard(),
          const SizedBox(height: 16),

          // 4. Cambiar contraseña
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Cambiar mi contraseña',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 12),
                  if (_pwdExito != null) ...[
                    Container(
                      padding: const EdgeInsets.all(10),
                      margin: const EdgeInsets.only(bottom: 12),
                      decoration: BoxDecoration(
                        color: AppColors.successSoft,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.check_circle_outline,
                              color: AppColors.success, size: 18),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(_pwdExito!,
                                style: const TextStyle(
                                    color: AppColors.success,
                                    fontWeight: FontWeight.w600,
                                    fontSize: 13)),
                          ),
                        ],
                      ),
                    ),
                  ],
                  if (_pwdError != null) ...[
                    Container(
                      padding: const EdgeInsets.all(10),
                      margin: const EdgeInsets.only(bottom: 12),
                      decoration: BoxDecoration(
                        color: AppColors.errorSoft,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.error_outline,
                              color: AppColors.error, size: 18),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(_pwdError!,
                                style: const TextStyle(
                                    color: AppColors.error,
                                    fontWeight: FontWeight.w500,
                                    fontSize: 13)),
                          ),
                        ],
                      ),
                    ),
                  ],
                  TextFormField(
                    controller: _pwdActual,
                    obscureText: !_verPwd,
                    onChanged: (_) => setState(() {}),
                    decoration: InputDecoration(
                      labelText: 'Contraseña actual',
                      suffixIcon: IconButton(
                        icon: Icon(_verPwd
                            ? Icons.visibility_off_outlined
                            : Icons.visibility_outlined),
                        onPressed: () => setState(() => _verPwd = !_verPwd),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _pwdNueva,
                    obscureText: !_verPwd,
                    onChanged: (_) => setState(() {}),
                    decoration: const InputDecoration(
                      labelText: 'Nueva contraseña',
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _pwdConfirm,
                    obscureText: !_verPwd,
                    onChanged: (_) => setState(() {}),
                    decoration: const InputDecoration(
                      labelText: 'Confirmar nueva contraseña',
                    ),
                  ),
                  const SizedBox(height: 12),
                  PasswordChecklistWidget(checks: pwdEval.checks),
                  const SizedBox(height: 14),
                  ElevatedButton(
                    onPressed: puedeCambiarPwd ? _actualizarPassword : null,
                    child: _cambiandoPwd
                        ? const SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(
                                strokeWidth: 2, color: Colors.white),
                          )
                        : const Text('Actualizar contraseña'),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),

          OutlinedButton.icon(
            onPressed: () async {
              final confirmar = await showDialog<bool>(
                context: context,
                builder: (ctx) => AlertDialog(
                  icon: const Icon(Icons.logout, color: AppColors.error),
                  title: const Text('¿Cerrar sesión?'),
                  content: const Text(
                      'Tendrás que iniciar sesión de nuevo para volver a usar la app.'),
                  actions: [
                    TextButton(
                      onPressed: () => Navigator.of(ctx).pop(false),
                      child: const Text('Cancelar'),
                    ),
                    FilledButton(
                      style: FilledButton.styleFrom(
                          backgroundColor: AppColors.error),
                      onPressed: () => Navigator.of(ctx).pop(true),
                      child: const Text('Sí, salir'),
                    ),
                  ],
                ),
              );
              if (confirmar == true) authCtrl.logout();
            },
            icon: const Icon(Icons.logout, color: AppColors.error),
            label: const Text(
              'Cerrar sesión',
              style: TextStyle(color: AppColors.error),
            ),
            style: OutlinedButton.styleFrom(
              side: BorderSide(color: AppColors.error.withValues(alpha: 0.4)),
            ),
          ),
          const SizedBox(height: 16),
        ],
      ),
    );
  }
}
