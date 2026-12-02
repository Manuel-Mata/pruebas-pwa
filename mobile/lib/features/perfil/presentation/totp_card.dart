import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../../../core/error/failure.dart';
import '../../../core/theme/app_theme.dart';
import 'perfil_page.dart';

/// Tarjeta para activar/desactivar Google Authenticator (TOTP) con código QR.
class TotpCard extends ConsumerStatefulWidget {
  const TotpCard({super.key});

  @override
  ConsumerState<TotpCard> createState() => _TotpCardState();
}

class _TotpCardState extends ConsumerState<TotpCard> {
  final _codigo = TextEditingController();
  bool _activo = false;
  bool _cargando = false;
  Map<String, String>? _setup;
  String? _exito;
  String? _error;

  @override
  void initState() {
    super.initState();
    _cargarEstado();
  }

  @override
  void dispose() {
    _codigo.dispose();
    super.dispose();
  }

  Future<void> _cargarEstado() async {
    try {
      final h = await ref.read(perfilDataSourceProvider).totpHabilitado();
      if (mounted) setState(() => _activo = h);
    } catch (_) {}
  }

  Future<void> _iniciar() async {
    setState(() {
      _cargando = true;
      _error = null;
      _exito = null;
    });
    try {
      final s = await ref.read(perfilDataSourceProvider).totpIniciar();
      if (mounted) setState(() => _setup = s);
    } catch (e) {
      if (mounted) setState(() => _error = mensajeDeError(e));
    } finally {
      if (mounted) setState(() => _cargando = false);
    }
  }

  Future<void> _confirmar(String accion) async {
    setState(() {
      _cargando = true;
      _error = null;
      _exito = null;
    });
    try {
      await ref
          .read(perfilDataSourceProvider)
          .totpConfirmar(accion, _codigo.text.trim());
      final activar = accion == 'enable';
      if (!mounted) return;
      setState(() {
        _activo = activar;
        _setup = null;
        _codigo.clear();
        _exito = activar
            ? 'Google Authenticator activado. Ahora iniciarás sesión con el código de la app.'
            : 'Google Authenticator desactivado. Volverás a recibir el código por correo.';
      });
    } catch (e) {
      if (mounted) setState(() => _error = mensajeDeError(e));
    } finally {
      if (mounted) setState(() => _cargando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final completo = _codigo.text.trim().length == 6;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Google Authenticator',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w700,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              'Escanea un QR para iniciar sesión con un código de la app en lugar del correo. Estado: ${_activo ? 'Activado' : 'Desactivado'}',
              style: const TextStyle(
                  fontSize: 13, color: AppColors.textSecondary),
            ),
            if (_exito != null) ...[
              const SizedBox(height: 10),
              Text(_exito!,
                  style: const TextStyle(
                      color: AppColors.success, fontWeight: FontWeight.w600)),
            ],
            if (_error != null) ...[
              const SizedBox(height: 10),
              Text(_error!,
                  style: const TextStyle(
                      color: AppColors.error, fontWeight: FontWeight.w600)),
            ],
            const SizedBox(height: 12),
            if (_setup == null && !_activo)
              FilledButton.icon(
                onPressed: _cargando ? null : _iniciar,
                icon: const Icon(Icons.qr_code_2),
                label: Text(_cargando ? 'Generando...' : 'Configurar'),
              ),
            if (_setup != null) ...[
              Center(
                child: Container(
                  padding: const EdgeInsets.all(10),
                  color: Colors.white,
                  child: QrImageView(
                    data: _setup!['otpauthUri']!,
                    size: 190,
                  ),
                ),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: SelectableText(
                      'Clave manual: ${_setup!['secreto']}',
                      style: const TextStyle(fontSize: 12.5),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Copiar clave',
                    icon: const Icon(Icons.copy, size: 18),
                    onPressed: () => Clipboard.setData(
                        ClipboardData(text: _setup!['secreto']!)),
                  ),
                ],
              ),
            ],
            if (_setup != null || _activo) ...[
              const SizedBox(height: 8),
              TextField(
                controller: _codigo,
                keyboardType: TextInputType.number,
                inputFormatters: [
                  FilteringTextInputFormatter.digitsOnly,
                  LengthLimitingTextInputFormatter(6),
                ],
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(
                  labelText: 'Código de 6 dígitos',
                  hintText: '000000',
                ),
              ),
              const SizedBox(height: 10),
              _setup != null
                  ? FilledButton(
                      onPressed:
                          (_cargando || !completo) ? null : () => _confirmar('enable'),
                      child: const Text('Verificar y activar'),
                    )
                  : OutlinedButton(
                      onPressed:
                          (_cargando || !completo) ? null : () => _confirmar('disable'),
                      child: const Text('Desactivar (requiere código)'),
                    ),
            ],
          ],
        ),
      ),
    );
  }
}
