import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/error/failure.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/utils/validators.dart';
import '../../catalogo/domain/producto.dart';
import '../../catalogo/presentation/service_icons.dart';
import '../domain/cuenta.dart';
import '../domain/transaccion.dart';
import 'compras_providers.dart';
import 'ticket_widget.dart';

String _generarUpc() =>
    'upc-${DateTime.now().millisecondsSinceEpoch}-${DateTime.now().microsecond}';

enum _PasoCompra { form, confirmar, resultado }

class ComprarPage extends ConsumerStatefulWidget {
  final Producto producto;
  const ComprarPage({super.key, required this.producto});
  @override
  ConsumerState<ComprarPage> createState() => _ComprarPageState();
}

class _ComprarPageState extends ConsumerState<ComprarPage> {
  Cuenta? _cuenta;
  final _referencia = TextEditingController();
  bool _procesando = false;
  String? _error;
  Transaccion? _resultado;
  DateTime? _fechaLocalResultado;

  _PasoCompra _paso = _PasoCompra.form;
  String _claveOperacion = '';

  bool get _esTelefono => widget.producto.tipoFront == 1;

  @override
  void dispose() {
    _referencia.dispose();
    super.dispose();
  }

  bool get _saldoInsuficiente =>
      _cuenta != null && _cuenta!.saldo < widget.producto.precio;

  void _irAConfirmar() {
    final errRef =
        Validadores.referencia(_referencia.text, esTelefono: _esTelefono);
    if (_cuenta == null) {
      setState(() => _error = 'Selecciona una cuenta de cargo.');
      return;
    }
    if (errRef != null) {
      setState(() => _error = errRef);
      return;
    }
    if (_saldoInsuficiente) {
      setState(() => _error = 'Saldo insuficiente en la cuenta seleccionada.');
      return;
    }
    setState(() {
      _error = null;
      _claveOperacion = _generarUpc();
      _paso = _PasoCompra.confirmar;
    });
  }

  void _volverAModificar() {
    setState(() => _paso = _PasoCompra.form);
  }

  Future<void> _confirmarPago() async {
    setState(() {
      _procesando = true;
      _error = null;
      _resultado = null;
    });
    final fechaLocal = DateTime.now();
    try {
      final tx = await ref.read(comprasDataSourceProvider).comprar(
            cuentaId: _cuenta!.id,
            idServicio: widget.producto.idServicio,
            idProducto: widget.producto.idProducto,
            referenciaPago: _referencia.text.trim(),
            idempotencyKey: _claveOperacion,
          );
      if (!mounted) return;
      setState(() {
        _resultado = tx;
        _fechaLocalResultado = (tx.fechaSolicitud == null || tx.fechaSolicitud!.isEmpty)
            ? fechaLocal
            : null;
        _paso = _PasoCompra.resultado;
      });
      ref.invalidate(historialProvider);
      ref.invalidate(misCuentasProvider);
      if (tx.ticketEnviado != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(tx.ticketEnviado == true
                ? 'Comprobante enviado a tu correo electrónico.'
                : 'No se pudo enviar el comprobante por correo.'),
            duration: const Duration(seconds: 4),
          ),
        );
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = mensajeDeError(e));
    } finally {
      if (mounted) setState(() => _procesando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.producto;
    final estilo = estiloServicio(p.servicio);
    final cuentas = ref.watch(misCuentasProvider);

    final refTexto = _referencia.text.trim();
    final refErr = refTexto.isEmpty
        ? null
        : Validadores.referencia(_referencia.text, esTelefono: _esTelefono);
    final puedeContinuar = _cuenta != null &&
        refTexto.isNotEmpty &&
        refErr == null &&
        !_saldoInsuficiente;

    return Scaffold(
      appBar: AppBar(title: const Text('Comprar servicio')),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            if (_paso != _PasoCompra.resultado)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    children: [
                      CircleAvatar(
                        radius: 26,
                        backgroundColor: estilo.color.withValues(alpha: 0.14),
                        child: Icon(estilo.icon, color: estilo.color, size: 28),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              p.servicio,
                              style: const TextStyle(
                                fontSize: 12.5,
                                color: AppColors.textSecondary,
                              ),
                            ),
                            Text(
                              p.producto,
                              style: const TextStyle(
                                fontSize: 17,
                                fontWeight: FontWeight.w700,
                                color: AppColors.textPrimary,
                              ),
                            ),
                            if (p.legend != null && p.legend!.isNotEmpty)
                              Padding(
                                padding: const EdgeInsets.only(top: 4),
                                child: Text(
                                  p.legend!,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: AppColors.textSecondary,
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        '\$${p.precio.toStringAsFixed(2)}',
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w700,
                          color: AppColors.primary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            const SizedBox(height: 16),
            if (_paso == _PasoCompra.resultado && _resultado != null)
              _ResultadoCompra(
                tx: _resultado!,
                fechaLocal: _fechaLocalResultado,
              ),
            if (_paso == _PasoCompra.form)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        'Cuenta de cargo',
                        style: TextStyle(
                          fontWeight: FontWeight.w600,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 8),
                      cuentas.when(
                        loading: () => const LinearProgressIndicator(),
                        error: (e, _) => Text(
                          'No se pudieron cargar tus cuentas: ${mensajeDeError(e)}',
                          style: const TextStyle(color: AppColors.error),
                        ),
                        data: (lista) {
                          if (lista.isEmpty) {
                            return const Text(
                              'No tienes cuentas disponibles.',
                              style: TextStyle(color: AppColors.textSecondary),
                            );
                          }
                          _cuenta ??= lista.first;
                          return DropdownButtonFormField<Cuenta>(
                            initialValue: _cuenta,
                            isExpanded: true,
                            items: lista
                                .map((c) => DropdownMenuItem(
                                      value: c,
                                      child: Text(
                                          '${c.numeroCuenta}  ·  \$${c.saldo.toStringAsFixed(2)}'),
                                    ))
                                .toList(),
                            onChanged: (c) => setState(() => _cuenta = c),
                          );
                        },
                      ),
                      if (_saldoInsuficiente)
                        const Padding(
                          padding: EdgeInsets.only(top: 6),
                          child: Text(
                            'Saldo insuficiente para este producto.',
                            style:
                                TextStyle(color: AppColors.error, fontSize: 12),
                          ),
                        ),
                      const SizedBox(height: 16),
                      Text(
                        _esTelefono
                            ? 'Número telefónico'
                            : 'Referencia de pago',
                        style: const TextStyle(
                          fontWeight: FontWeight.w600,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 8),
                      TextField(
                        controller: _referencia,
                        keyboardType: _esTelefono
                            ? TextInputType.phone
                            : TextInputType.text,
                        inputFormatters: _esTelefono
                            ? [
                                FilteringTextInputFormatter.digitsOnly,
                                LengthLimitingTextInputFormatter(10),
                              ]
                            : [LengthLimitingTextInputFormatter(50)],
                        onChanged: (_) => setState(() {}),
                        decoration: InputDecoration(
                          hintText: _esTelefono ? '5551234567' : 'Referencia',
                          errorText: refErr,
                          counterText:
                              _esTelefono ? '${refTexto.length}/10' : null,
                        ),
                      ),
                      if (_error != null) ...[
                        const SizedBox(height: 12),
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: AppColors.errorSoft,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(
                            _error!,
                            style: const TextStyle(
                                color: AppColors.error, fontSize: 13),
                          ),
                        ),
                      ],
                      const SizedBox(height: 18),
                      ElevatedButton.icon(
                        onPressed: puedeContinuar ? _irAConfirmar : null,
                        icon: const Icon(Icons.arrow_forward, size: 18),
                        label: const Text('Continuar'),
                      ),
                    ],
                  ),
                ),
              ),
            if (_paso == _PasoCompra.confirmar)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Icon(Icons.receipt_long,
                              color: AppColors.primary, size: 22),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text(
                                  'Confirmar y pagar',
                                  style: TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w700,
                                    color: AppColors.textPrimary,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  'Revisa los datos antes de confirmar. Al confirmar se envía el pago una sola vez.',
                                  style: const TextStyle(
                                    fontSize: 12.5,
                                    color: AppColors.textSecondary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const Divider(height: 24),
                      _filaConfirmar('Producto', p.producto),
                      _filaConfirmar(
                        'Cuenta',
                        _cuenta != null ? _cuenta!.numeroCuenta : '—',
                      ),
                      _filaConfirmar(
                          'Importe total', '\$${p.precio.toStringAsFixed(2)} MXN'),
                      _filaConfirmar('Destino', refTexto),
                      const SizedBox(height: 10),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: AppColors.surfaceMuted,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: AppColors.border),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Clave de esta operación (evita cobros duplicados)',
                              style: TextStyle(
                                fontSize: 11.5,
                                color: AppColors.textSecondary,
                              ),
                            ),
                            const SizedBox(height: 3),
                            Text(
                              _claveOperacion,
                              style: const TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w600,
                                color: AppColors.textPrimary,
                              ),
                            ),
                          ],
                        ),
                      ),
                      if (_error != null) ...[
                        const SizedBox(height: 12),
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: AppColors.errorSoft,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(
                            _error!,
                            style: const TextStyle(
                                color: AppColors.error, fontSize: 13),
                          ),
                        ),
                      ],
                      const SizedBox(height: 18),
                      ElevatedButton(
                        onPressed: _procesando ? null : _confirmarPago,
                        child: _procesando
                            ? const SizedBox(
                                width: 22,
                                height: 22,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2.5,
                                  color: Colors.white,
                                ),
                              )
                            : Text(
                                'Confirmar y pagar \$${p.precio.toStringAsFixed(2)} MXN'),
                      ),
                      const SizedBox(height: 10),
                      OutlinedButton(
                        onPressed: _procesando ? null : _volverAModificar,
                        child: const Text('Modificar datos'),
                      ),
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _filaConfirmar(String etiqueta, String valor) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 110,
            child: Text(
              etiqueta,
              style: const TextStyle(
                fontSize: 12.5,
                color: AppColors.textSecondary,
              ),
            ),
          ),
          Expanded(
            child: Text(
              valor,
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: AppColors.textPrimary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ResultadoCompra extends StatelessWidget {
  final Transaccion tx;
  final DateTime? fechaLocal;
  const _ResultadoCompra({required this.tx, this.fechaLocal});

  Future<void> _copiarFolio(BuildContext context) async {
    await Clipboard.setData(ClipboardData(text: '#${tx.id}'));
    if (!context.mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Folio copiado'), duration: Duration(seconds: 2)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final fallida = tx.estado != 'EXITOSA';
    return Card(
      color: fallida ? AppColors.errorSoft : AppColors.successSoft,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(
          color: (fallida ? AppColors.error : AppColors.success)
              .withValues(alpha: 0.4),
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Column(
              children: [
                CircleAvatar(
                  radius: 26,
                  backgroundColor: (fallida ? AppColors.error : AppColors.success)
                      .withValues(alpha: 0.15),
                  child: Icon(
                    fallida ? Icons.close_rounded : Icons.check_rounded,
                    color: fallida ? AppColors.error : AppColors.success,
                    size: 28,
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  fallida ? 'Pago no completado' : 'Pago confirmado',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                    color: fallida ? AppColors.error : AppColors.success,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  fallida
                      ? (tx.mensaje ??
                          'El servicio del proveedor no estuvo disponible. Tu saldo no fue descontado.')
                      : 'El servidor confirmó tu pago.',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                      fontSize: 13, color: AppColors.textSecondary),
                ),
              ],
            ),
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppColors.surface,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppColors.border),
              ),
              child: TicketView(t: tx, fechaLocal: fechaLocal),
            ),
            LeyendaServicioBox(leyenda: tx.leyenda),
            TicketEnviadoAviso(enviado: tx.ticketEnviado),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppColors.surface,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: AppColors.border),
              ),
              child: const Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(Icons.receipt_long, size: 16, color: AppColors.primary),
                  SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Este comprobante es constancia válida de tu pago. El folio es único e irrepetible y queda registrado en tu historial.',
                      style: TextStyle(
                        fontSize: 11.5,
                        color: AppColors.textSecondary,
                        height: 1.35,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => _copiarFolio(context),
                    icon: const Icon(Icons.copy, size: 16),
                    label: const Text('Copiar folio'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => Navigator.of(context).pop(),
                    icon: const Icon(Icons.arrow_back, size: 16),
                    label: const Text('Volver'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
