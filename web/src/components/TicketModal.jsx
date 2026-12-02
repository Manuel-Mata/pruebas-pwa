import { useState } from 'react';
import { descargarTicketPdf } from '../utils/ticketPdf';
import {
  IconCheck,
  IconX,
  IconCopy,
  IconPrinter,
  IconReceipt,
  IconInfo,
} from './Icons';

function formatearFecha(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleString('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  });
}

const ETIQUETA_ESTADO = {
  EXITOSA: 'Exitosa',
  FALLIDA: 'No completada',
  EN_RECONCILIACION: 'En verificación',
  PENDIENTE: 'En proceso',
  REVERTIDA: 'Revertida',
};

const LEYENDA_LEGAL =
  'Este comprobante es constancia válida de tu pago. El folio es único e irrepetible y queda registrado en tu historial.';

export default function TicketModal({ transaccion, onClose, inline = false }) {
  const [detalleAbierto, setDetalleAbierto] = useState(false);
  const [folioCopiado, setFolioCopiado] = useState(false);

  if (!transaccion) return null;

  const esExitosa = transaccion.estado === 'EXITOSA';
  const esFallida = transaccion.estado === 'FALLIDA';
  const estadoTexto = ETIQUETA_ESTADO[transaccion.estado] || transaccion.estado;

  const fechaServidor = formatearFecha(transaccion.fechaSolicitud);
  const fechaMostrar = fechaServidor || formatearFecha(transaccion._fechaLocal) || '—';
  const etiquetaFecha = fechaServidor ? 'Fecha (servidor)' : 'Fecha (registrada localmente)';

  const folio = `#${transaccion.id ?? '—'}`;

  async function copiarFolio() {
    try {
      await navigator.clipboard.writeText(folio);
      setFolioCopiado(true);
      setTimeout(() => setFolioCopiado(false), 1800);
    } catch {
      // Si el navegador no permite portapapeles, no rompemos la UI.
    }
  }

  const contenido = (
    <div className="ticket-card">
      <div className="resultado-header">
        <span className="ticket-kicker">Resultado de la operación</span>
        <div className={`resultado-icono ${esExitosa ? 'resultado-icono-ok' : 'resultado-icono-error'}`}>
          {esExitosa ? <IconCheck size={28} strokeWidth={3} /> : <IconX size={28} strokeWidth={3} />}
        </div>
        <h3 className="resultado-titulo">{esExitosa ? 'Pago confirmado' : 'Pago no completado'}</h3>
        <p className="resultado-subtitulo">
          {esExitosa
            ? 'El servidor confirmó tu pago.'
            : transaccion.mensaje || 'El servicio del proveedor no estuvo disponible. Tu saldo no fue descontado.'}
        </p>
      </div>

      <div className="ticket-amount-box">
        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Monto de la operación</span>
        <div className="price" style={{ fontSize: '1.6rem' }}>
          ${Number(transaccion.monto ?? 0).toFixed(2)} MXN
        </div>
      </div>

      <dl className="ticket-grid">
        <div>
          <dt>Servicio</dt>
          <dd>{transaccion.servicioNombre || (transaccion.idServicio ? `#${transaccion.idServicio}` : '—')}</dd>
        </div>
        <div>
          <dt>{etiquetaFecha}</dt>
          <dd>{fechaMostrar}</dd>
        </div>
        <div>
          <dt>Folio de seguimiento</dt>
          <dd className="mono">{folio}</dd>
        </div>
        <div>
          <dt>Referencia interna (UPC)</dt>
          <dd className="mono">{transaccion.upc || '—'}</dd>
        </div>
      </dl>

      {detalleAbierto && (
        <dl className="ticket-grid ticket-grid-expandido">
          <div>
            <dt>Producto</dt>
            <dd>{transaccion.productoNombre || (transaccion.idProducto ? `#${transaccion.idProducto}` : '—')}</dd>
          </div>
          <div>
            <dt>Referencia / Teléfono</dt>
            <dd className="mono">{transaccion.referenciaPago || '—'}</dd>
          </div>
          <div>
            <dt>Autorización</dt>
            <dd className="mono">{transaccion.numAutorizacion || transaccion.idTxGestoPago || 'N/A'}</dd>
          </div>
          <div>
            <dt>Motivo / Respuesta</dt>
            <dd>{transaccion.mensaje || 'Operación registrada.'}</dd>
          </div>
        </dl>
      )}

      {esFallida && (
        <div className="alert alert-warning" style={{ marginTop: '14px' }}>
          <strong>Tu saldo no fue descontado.</strong> El intento quedó registrado en tu historial.
        </div>
      )}

      <div className="ticket-leyenda">
        <IconReceipt size={16} />
        <span>
          {LEYENDA_LEGAL}
        </span>
      </div>
      {(transaccion.leyenda || transaccion.legend) && (
        <div className="ticket-leyenda" style={{ marginTop: '8px' }}>
          <IconInfo size={16} />
          <span><strong>Leyenda del servicio:</strong> {transaccion.leyenda || transaccion.legend}</span>
        </div>
      )}
      {transaccion.ticketEnviado === true && (
        <div className="alert alert-success" style={{ marginTop: '10px' }}>
          Te enviamos el comprobante a tu correo electrónico.
        </div>
      )}
      {transaccion.ticketEnviado === false && (
        <div className="alert alert-warning" style={{ marginTop: '10px' }}>
          No pudimos enviar el comprobante a tu correo. Puedes descargarlo desde aquí o consultarlo en tu historial.
        </div>
      )}

      <div className="ticket-acciones">
        <button type="button" className="btn btn-secondary btn-sm" onClick={copiarFolio}>
          <IconCopy size={15} /> {folioCopiado ? 'Folio copiado' : 'Copiar folio'}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => descargarTicketPdf(transaccion)}
        >
          <IconPrinter size={15} /> Imprimir o guardar PDF
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDetalleAbierto((v) => !v)}>
          <IconReceipt size={15} /> {detalleAbierto ? 'Ocultar comprobante' : 'Ver comprobante'}
        </button>
      </div>

      {onClose && (
        <button type="button" className="btn btn-block" style={{ marginTop: '14px' }} onClick={onClose}>
          Cerrar
        </button>
      )}
    </div>
  );

  if (inline) {
    return contenido;
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {contenido}
      </div>
    </div>
  );
}
