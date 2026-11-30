import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../../core/theme/app_theme.dart';
import '../domain/transaccion.dart';

class TicketView extends StatelessWidget {
  final Transaccion t;
  const TicketView({super.key, required this.t});

  String? _formatearFecha(String? raw) {
    if (raw == null || raw.isEmpty) return raw;
    final dt = DateTime.tryParse(raw);
    if (dt == null) return raw;
    return DateFormat('dd/MM/yyyy HH:mm').format(dt.toLocal());
  }

  Widget _fila(String k, String? v) {
    if (v == null || v.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 110,
            child: Text(
              k,
              style: const TextStyle(
                fontSize: 13,
                color: AppColors.textSecondary,
              ),
            ),
          ),
          Expanded(
            child: Text(
              v,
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
    final c = AppColors.estadoColor(t.estado);
    final bg = AppColors.estadoBg(t.estado);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text(
              'Comprobante',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w700,
                color: AppColors.textPrimary,
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: bg,
                borderRadius: BorderRadius.circular(999),
              ),
              child: Text(
                AppColors.estadoEtiqueta(t.estado),
                style: TextStyle(
                  color: c,
                  fontWeight: FontWeight.w700,
                  fontSize: 12,
                ),
              ),
            ),
          ],
        ),
        const Divider(height: 24),
        _fila('Servicio', t.servicioNombre),
        _fila('Producto', t.productoNombre),
        _fila('Referencia', t.referenciaPago),
        _fila('Monto', '\$${t.monto.toStringAsFixed(2)}'),
        _fila('Rastreo', t.upc),
        _fila('Autorización', t.numAutorizacion),
        _fila('Fecha', _formatearFecha(t.fechaSolicitud)),
        _fila('Motivo', t.mensaje),
      ],
    );
  }
}

void mostrarTicket(BuildContext context, Transaccion t) {
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    backgroundColor: AppColors.surface,
    builder: (_) => Padding(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
      child: SingleChildScrollView(child: TicketView(t: t)),
    ),
  );
}
