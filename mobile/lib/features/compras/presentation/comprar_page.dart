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

  bool get _esTelefono => widget.producto.tipoFront == 1;

  @override
  void dispose() {
    _referencia.dispose();
    super.dispose();
  }

  bool get _saldoInsuficiente =>
      _cuenta != null && _cuenta!.saldo < widget.producto.precio;

  Future<void> _pagar() async {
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
      _procesando = true;
      _error = null;
      _resultado = null;
    });
    try {
      final tx = await ref.read(comprasDataSourceProvider).comprar(
            cuentaId: _cuenta!.id,
            idServicio: widget.producto.idServicio,
            idProducto: widget.producto.idProducto,
            referenciaPago: _referencia.text.trim(),
            idempotencyKey: _generarUpc(),
          );
      if (!mounted) return;
      setState(() => _resultado = tx);
      ref.invalidate(historialProvider);
      ref.invalidate(misCuentasProvider);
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
    final puedePagar = _cuenta != null &&
        refTexto.isNotEmpty &&
        refErr == null &&
        !_saldoInsuficiente &&
        !_procesando;

    return Scaffold(
      appBar: AppBar(title: const Text('Comprar servicio')),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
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
            if (_resultado != null) ...[
              _ResultadoCompra(tx: _resultado!),
              const SizedBox(height: 16),
            ],
            if (_resultado == null)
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
                      ElevatedButton(
                        onPressed: puedePagar ? _pagar : null,
                        child: _procesando
                            ? const SizedBox(
                                width: 22,
                                height: 22,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2.5,
                                  color: Colors.white,
                                ),
                              )
                            : const Text('Pagar ahora'),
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
}

class _ResultadoCompra extends StatelessWidget {
  final Transaccion tx;
  const _ResultadoCompra({required this.tx});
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
            Row(
              children: [
                Icon(
                  fallida
                      ? Icons.cancel_outlined
                      : Icons.check_circle_outline,
                  color: fallida ? AppColors.error : AppColors.success,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    fallida
                        ? 'No se pudo realizar la venta'
                        : 'Compra exitosa',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                      color: fallida ? AppColors.error : AppColors.success,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              fallida
                  ? 'No pudimos completar tu pago en este momento. Tu saldo no fue descontado.'
                  : 'Tu pago se realizó correctamente.',
              style: const TextStyle(
                  fontSize: 13, color: AppColors.textSecondary),
            ),
            const SizedBox(height: 14),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppColors.surface,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppColors.border),
              ),
              child: TicketView(t: tx),
            ),
            const SizedBox(height: 14),
            OutlinedButton.icon(
              onPressed: () => Navigator.of(context).pop(),
              icon: const Icon(Icons.arrow_back),
              label: const Text('Volver al catálogo'),
            ),
          ],
        ),
      ),
    );
  }
}
