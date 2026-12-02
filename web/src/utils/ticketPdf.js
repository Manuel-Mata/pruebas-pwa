import { jsPDF } from 'jspdf';

function formatearFecha(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleString('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  });
}

export function descargarTicketPdf(tx) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a5',
  });

  const esExitosa = tx.estado === 'EXITOSA';
  const colorEstado = esExitosa ? [46, 158, 91] : [209, 67, 67];
  const etiquetasEstado = {
    EXITOSA: 'Exitosa',
    FALLIDA: 'No completada',
    EN_RECONCILIACION: 'En verificación',
    PENDIENTE: 'En proceso',
    REVERTIDA: 'Revertida',
  };
  const estadoLegible = etiquetasEstado[tx.estado] || tx.estado || 'Procesada';

  // Encabezado azul GestoPago
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, 148, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('GESTOPAGO · COMPROBANTE', 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Ecosistema de Comercio Digital · Ticket de Operación', 14, 21);

  // Estado y Monto
  doc.setTextColor(23, 33, 43);
  doc.setFontSize(10);
  doc.text('Estado de la operación:', 14, 38);

  doc.setTextColor(...colorEstado);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(String(estadoLegible), 58, 38);

  doc.setTextColor(23, 33, 43);
  doc.setFontSize(18);
  const montoTexto = `$${Number(tx.monto ?? 0).toFixed(2)} MXN`;
  doc.text(montoTexto, 14, 49);

  // Línea divisoria
  doc.setDrawColor(215, 221, 227);
  doc.line(14, 54, 134, 54);

  const filas = [
    ['Folio interno:', `#${tx.id ?? '—'}`],
    ['Servicio:', tx.servicioNombre || (tx.idServicio ? `Servicio #${tx.idServicio}` : 'GestoPago')],
    ['Producto:', tx.productoNombre || (tx.idProducto ? `Producto #${tx.idProducto}` : 'Pago / Recarga')],
    ['Referencia / Teléfono:', tx.referenciaPago || '—'],
    ['Código de rastreo:', tx.upc || '—'],
    ['Autorización proveedor:', tx.numAutorizacion || tx.idTxGestoPago || 'N/A'],
    [
      tx.fechaSolicitud ? 'Fecha y hora (servidor):' : 'Fecha y hora (registrada localmente):',
      formatearFecha(tx.fechaSolicitud) || formatearFecha(tx._fechaLocal) || new Date().toLocaleString('es-MX'),
    ],
  ];

  let y = 63;
  doc.setFontSize(9.5);
  for (const [etiqueta, valor] of filas) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(102, 113, 125);
    doc.text(etiqueta, 14, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(23, 33, 43);
    const lineas = doc.splitTextToSize(String(valor), 75);
    doc.text(lineas, 60, y);
    y += Math.max(7, lineas.length * 5);
  }

  doc.line(14, y + 2, 134, y + 2);
  y += 10;

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(102, 113, 125);
  doc.text('Motivo / Detalle:', 14, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(23, 33, 43);
  const motivo =
    tx.estado === 'FALLIDA'
      ? `${tx.mensaje || 'No se pudo realizar la operación; el servicio externo no estuvo disponible.'} (Sin cargo a tu saldo)`
      : tx.mensaje || 'Operación procesada correctamente.';
  const lineasMotivo = doc.splitTextToSize(motivo, 120);
  doc.text(lineasMotivo, 14, y);

  doc.setFontSize(7.5);
  doc.setTextColor(140, 150, 160);
  const leyendaLegal = doc.splitTextToSize(
    'Este comprobante es constancia valida de tu pago. El folio es unico e irrepetible y queda registrado en tu historial.',
    120
  );
  doc.text(leyendaLegal, 14, 192);

  const leyendaServicio = tx.leyenda || tx.legend;
  if (leyendaServicio) {
    doc.setTextColor(60, 70, 80);
    const lineas = doc.splitTextToSize(`Leyenda del servicio: ${leyendaServicio}`, 120);
    doc.text(lineas, 14, 192 + leyendaLegal.length * 4 + 4);
  }

  const archivo = `ticket-gestopago-${tx.upc || tx.id || Date.now()}.pdf`;
  doc.save(archivo);
}
