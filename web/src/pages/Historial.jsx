import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCompras } from '../hooks/useCompras';

function formatearFecha(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-MX', {
    dateStyle: 'short',
    timeStyle: 'medium',
  });
}

export default function Historial() {
  const { obtenerHistorial } = useCompras();

  const [movimientos, setMovimientos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Historial de Compras</h1>
          <p className="page-subtitle">Movimientos registrados para tu cuenta autenticada.</p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="button" className="btn btn-secondary" onClick={cargar} disabled={loading}>
            {loading ? 'Actualizando...' : 'Actualizar'}
          </button>
          <Link to="/catalogo" className="btn btn-primary">
            Nueva compra
          </Link>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="card">
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Total de compras</div>
          <div className="kpi-value">{resumen.total}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Exitosas</div>
          <div className="kpi-value" style={{ color: 'var(--success-text)' }}>{resumen.exitosas}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Fallidas / Rechazadas</div>
          <div className="kpi-value" style={{ color: 'var(--danger-text)' }}>{resumen.fallidas}</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card table-wrapper">
        {loading ? (
          <p style={{ margin: 0 }}>Cargando historial...</p>
        ) : movimientos.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            Aún no tienes compras registradas. Ve al <Link to="/catalogo" style={{ color: 'var(--accent)', fontWeight: 600 }}>catálogo</Link> para realizar una.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha</th>
                <th>UPC</th>
                <th>Monto</th>
                <th>Estado</th>
                <th>Mensaje</th>
              </tr>
            </thead>
            <tbody>
              {movimientos.map((m) => (
                <tr key={m.id}>
                  <td className="mono">#{m.id}</td>
                  <td>{formatearFecha(m.fechaSolicitud)}</td>
                  <td className="mono">{m.upc}</td>
                  <td><strong>${Number(m.monto ?? 0).toFixed(2)}</strong></td>
                  <td>
                    <span className={`badge badge-${m.estado}`}>{m.estado}</span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    {m.mensaje || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
