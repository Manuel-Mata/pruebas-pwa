import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import '../../../core/theme/app_theme.dart';
import '../domain/transaccion.dart';

class TicketView extends StatelessWidget {
  final Transaccion t;
  final DateTime? fechaLocal;
  const TicketView({super.key, required this.t, this.fechaLocal});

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
        _fila(
          (t.fechaSolicitud != null && t.fechaSolicitud!.isNotEmpty)
              ? 'Fecha (servidor)'
              : 'Fecha (local)',
          (t.fechaSolicitud != null && t.fechaSolicitud!.isNotEmpty)
              ? _formatearFecha(t.fechaSolicitud)
              : (fechaLocal != null
                  ? DateFormat('dd/MM/yyyy HH:mm').format(fechaLocal!)
                  : null),
        ),
        _fila('Motivo', t.mensaje),
      ],
    );
  }
}

const String leyendaLegalFolio =
    'Este comprobante es constancia válida de tu pago. El folio es único e irrepetible y queda registrado en tu historial.';

class ComprobanteSheet extends StatelessWidget {
  final Transaccion t;
  const ComprobanteSheet({super.key, required this.t});

  @override
  Widget build(BuildContext context) {
    final fallida = t.estado != 'EXITOSA';
    final color = fallida ? AppColors.error : AppColors.success;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Center(
          child: CircleAvatar(
            radius: 28,
            backgroundColor: color.withValues(alpha: 0.15),
            child: Icon(
              fallida ? Icons.close_rounded : Icons.check_rounded,
              color: color,
              size: 30,
            ),
          ),
        ),
        const SizedBox(height: 10),
        Text(
          fallida ? 'Pago no completado' : 'Pago confirmado',
          textAlign: TextAlign.center,
          style: TextStyle(
              fontSize: 18, fontWeight: FontWeight.w800, color: color),
        ),
        const SizedBox(height: 14),
        Container(
          padding: const EdgeInsets.symmetric(vertical: 14),
          decoration: BoxDecoration(
            color: AppColors.primarySoft,
            borderRadius: BorderRadius.circular(14),
          ),
          child: Column(
            children: [
              const Text('Importe',
                  style: TextStyle(
                      fontSize: 12, color: AppColors.textSecondary)),
              Text(
                '\$${t.monto.toStringAsFixed(2)} MXN',
                style: const TextStyle(
                  fontSize: 26,
                  fontWeight: FontWeight.w800,
                  color: AppColors.primaryDark,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        TicketView(t: t),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: AppColors.surfaceMuted,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: AppColors.border),
          ),
          child: const Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(Icons.gavel_outlined, size: 16, color: AppColors.primary),
              SizedBox(width: 8),
              Expanded(
                child: Text(
                  leyendaLegalFolio,
                  style: TextStyle(
                    fontSize: 11.5,
                    height: 1.35,
                    color: AppColors.textSecondary,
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
                onPressed: () async {
                  await Clipboard.setData(ClipboardData(text: '#${t.id}'));
                  if (!context.mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Folio copiado')),
                  );
                },
                icon: const Icon(Icons.copy, size: 16),
                label: const Text('Copiar folio'),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: ElevatedButton(
                onPressed: () => Navigator.of(context).pop(),
                child: const Text('Cerrar'),
              ),
            ),
          ],
        ),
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
      child: SingleChildScrollView(child: ComprobanteSheet(t: t)),
    ),
  );
}
