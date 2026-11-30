import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import TicketModal from '../components/TicketModal';
import { useCompras } from '../hooks/useCompras';
import { descargarTicketPdf } from '../utils/ticketPdf';

function formatearFecha(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-MX', {
    dateStyle: 'short',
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

export default function Historial() {
  const { obtenerHistorial } = useCompras();

  const [movimientos, setMovimientos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ticketActivo, setTicketActivo] = useState(null);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const lista = await obtenerHistorial();
      setMovimientos(lista);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [obtenerHistorial]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const resumen = useMemo(() => {
    const exitosas = movimientos.filter((m) => m.estado === 'EXITOSA').length;
    const fallidas = movimientos.filter((m) => m.estado === 'FALLIDA').length;
    return { total: movimientos.length, exitosas, fallidas };
  }, [movimientos]);

  return (
    <div className="container-wide">
      <div className="page-header">
        <div>
          <h1 className="page-title">Historial de Compras</h1>
          <p className="page-subtitle">
            Consulta tus movimientos y descarga tus comprobantes en PDF.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={cargar} disabled={loading}>
            {loading ? 'Actualizando...' : 'Actualizar'}
          </button>
          <Link to="/catalogo" className="btn btn-primary btn-sm">
            Nueva compra
          </Link>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="card">
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Total de operaciones</div>
          <div className="kpi-value">{resumen.total}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Exitosas</div>
          <div className="kpi-value" style={{ color: 'var(--success)' }}>{resumen.exitosas}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No realizadas (Fallidas)</div>
          <div className="kpi-value" style={{ color: 'var(--danger)' }}>{resumen.fallidas}</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card table-wrapper">
        {loading ? (
          <p style={{ margin: 0 }}>Cargando historial...</p>
        ) : movimientos.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            Aún no tienes compras registradas. Ve al{' '}
            <Link to="/catalogo" style={{ color: 'var(--primary)', fontWeight: 700 }}>
              catálogo
            </Link>{' '}
            para realizar una.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Folio</th>
                <th>Fecha</th>
                <th>Producto / Servicio</th>
                <th>Referencia</th>
                <th>Monto</th>
                <th>Estado</th>
                <th>Código de rastreo</th>
                <th>Comprobante</th>
              </tr>
            </thead>
            <tbody>
              {movimientos.map((m) => (
                <tr key={m.id}>
                  <td className="mono">#{m.id}</td>
                  <td>{formatearFecha(m.fechaSolicitud)}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{m.productoNombre || 'Pago / Recarga'}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {m.servicioNombre || (m.idServicio ? `Servicio #${m.idServicio}` : 'GestoPago')}
                    </div>
                  </td>
                  <td className="mono">{m.referenciaPago || '—'}</td>
                  <td>
                    <strong>${Number(m.monto ?? 0).toFixed(2)}</strong>
                  </td>
                  <td>
                    <span className={`badge badge-${m.estado}`}>
                      {ETIQUETA_ESTADO[m.estado] || m.estado}
                    </span>
                  </td>
                  <td className="mono" style={{ maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {m.upc}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setTicketActivo(m)}
                      >
                        Ticket
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => descargarTicketPdf(m)}
                      >
                        PDF
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {ticketActivo && (
        <TicketModal transaccion={ticketActivo} onClose={() => setTicketActivo(null)} />
      )}
    </div>
  );
}
