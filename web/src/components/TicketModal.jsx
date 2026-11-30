import { descargarTicketPdf } from '../utils/ticketPdf';

function formatearFecha(iso) {
  if (!iso) return '—';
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

export default function TicketModal({ transaccion, onClose, inline = false }) {
  if (!transaccion) return null;

  const esFallida = transaccion.estado === 'FALLIDA';
  const estadoTexto = ETIQUETA_ESTADO[transaccion.estado] || transaccion.estado;

  const contenido = (
    <div className="ticket-card">
      <div className="ticket-header">
        <div>
          <span className="ticket-kicker">Comprobante de Operación</span>
          <h3 style={{ margin: '2px 0 0', fontSize: '1.15rem' }}>
            {transaccion.productoNombre || 'Pago / Recarga'}
          </h3>
        </div>
        <span className={`badge badge-${transaccion.estado}`}>{estadoTexto}</span>
      </div>

      {esFallida && (
        <div className="alert alert-warning" style={{ marginTop: '12px', marginBottom: '14px' }}>
          <strong>No se pudo realizar la venta:</strong> El servicio del proveedor externo no estuvo
          disponible en este momento. <strong>Tu saldo no fue descontado</strong> y el intento quedó
          registrado en tu historial.
        </div>
      )}

      <div className="ticket-amount-box">
        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Monto de la operación</span>
        <div className="price" style={{ fontSize: '1.6rem' }}>
          ${Number(transaccion.monto ?? 0).toFixed(2)} MXN
        </div>
      </div>

      <dl className="ticket-grid">
        <div>
          <dt>Folio</dt>
          <dd className="mono">#{transaccion.id}</dd>
        </div>
        <div>
          <dt>Servicio</dt>
          <dd>{transaccion.servicioNombre || (transaccion.idServicio ? `#${transaccion.idServicio}` : '—')}</dd>
        </div>
        <div>
          <dt>Producto</dt>
          <dd>{transaccion.productoNombre || (transaccion.idProducto ? `#${transaccion.idProducto}` : '—')}</dd>
        </div>
        <div>
          <dt>Referencia / Teléfono</dt>
          <dd className="mono">{transaccion.referenciaPago || '—'}</dd>
        </div>
        <div>
          <dt>Código de rastreo</dt>
          <dd className="mono">{transaccion.upc}</dd>
        </div>
        <div>
          <dt>Autorización</dt>
          <dd className="mono">{transaccion.numAutorizacion || transaccion.idTxGestoPago || 'N/A'}</dd>
        </div>
        <div>
          <dt>Fecha y hora</dt>
          <dd>{formatearFecha(transaccion.fechaSolicitud)}</dd>
        </div>
        <div>
          <dt>Motivo / Respuesta</dt>
          <dd>{transaccion.mensaje || 'Operación registrada.'}</dd>
        </div>
      </dl>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '18px' }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => descargarTicketPdf(transaccion)}
        >
          ⬇ Descargar Ticket en PDF
        </button>
        {onClose && (
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cerrar
          </button>
        )}
      </div>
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
