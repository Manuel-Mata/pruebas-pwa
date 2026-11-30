import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import TicketModal from '../components/TicketModal';
import { useCompras } from '../hooks/useCompras';
import ServiceIcon from '../utils/serviceIcons';

function generarUpc() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `upc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function Comprar() {
  const { id } = useParams();
  const location = useLocation();
  const { obtenerProducto, obtenerCuentasCliente, realizarCompra } = useCompras();

  const [producto, setProducto] = useState(location.state?.producto || null);
  const [cuentas, setCuentas] = useState([]);
  const [cuentaId, setCuentaId] = useState('');
  const [referenciaPago, setReferenciaPago] = useState('');
  const [loadingInit, setLoadingInit] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    let activo = true;
    async function cargar() {
      setLoadingInit(true);
      setError('');
      try {
        const [prod, listaCuentas] = await Promise.all([
          location.state?.producto ? Promise.resolve(location.state.producto) : obtenerProducto(id),
          obtenerCuentasCliente(),
        ]);
        if (!activo) return;
        setProducto(prod);
        setCuentas(listaCuentas);
        const cuentaActiva = listaCuentas.find((c) => c.estatus === 'ACTIVA') || listaCuentas[0];
        if (cuentaActiva?.id) {
          setCuentaId(String(cuentaActiva.id));
        }
      } catch (err) {
        if (activo) setError(err.message);
      } finally {
        if (activo) setLoadingInit(false);
      }
    }
    cargar();
    return () => {
      activo = false;
    };
  }, [id, location.state?.producto, obtenerProducto, obtenerCuentasCliente]);

  const esTelefono = producto?.tipoFront === 1;
  const refLimpia = referenciaPago.trim();
  const refInvalida =
    refLimpia.length > 0 && esTelefono && !/^\d{10}$/.test(refLimpia);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!producto || refInvalida || !refLimpia) return;
    setError('');
    setResultado(null);
    setSubmitting(true);
    try {
      const resp = await realizarCompra({
        cuentaId: Number(cuentaId),
        idServicio: producto.idServicio,
        idProducto: producto.idProducto,
        referenciaPago: refLimpia,
        idempotencyKey: generarUpc(),
      });
      setResultado(resp);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingInit) {
    return (
      <div className="container">
        <div className="card">Cargando información del producto y tus cuentas...</div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '680px' }}>
      <div style={{ marginBottom: '16px' }}>
        <Link to="/catalogo" style={{ color: 'var(--primary)', fontWeight: 700, fontSize: '0.9rem' }}>
          ← Volver al catálogo
        </Link>
      </div>

      {producto && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
            <ServiceIcon servicio={producto.servicio} tipoFront={producto.tipoFront} size="lg" />
            <div style={{ flex: 1, minWidth: '200px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                <span className="badge badge-ADMIN">{producto.servicio}</span>
                <span className="badge badge-neutral">
                  {esTelefono ? 'Recarga telefónica' : 'Pago con referencia'}
                </span>
              </div>
              <h1 style={{ margin: '0 0 4px', fontSize: '1.35rem' }}>{producto.producto}</h1>
            </div>
            <div className="price" style={{ fontSize: '1.75rem', color: 'var(--primary)' }}>
              ${Number(producto.precio ?? 0).toFixed(2)}
            </div>
          </div>

          {producto.legend && (
            <p style={{ marginTop: '14px', marginBottom: 0, fontSize: '0.83rem', color: 'var(--text-muted)', background: 'var(--surface-muted)', padding: '10px 14px', borderRadius: '10px' }}>
              {producto.legend}
            </p>
          )}
        </div>
      )}

      {resultado && (
        <div style={{ marginBottom: '20px' }}>
          <TicketModal transaccion={resultado} inline />
          <div style={{ marginTop: '12px', textAlign: 'right' }}>
            <Link to="/historial" style={{ color: 'var(--primary)', fontWeight: 700, fontSize: '0.9rem' }}>
              Ir al historial completo →
            </Link>
          </div>
        </div>
      )}

      <div className="card">
        <h2 style={{ margin: '0 0 16px', fontSize: '1.12rem' }}>Confirmar pago</h2>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="cuentaId">
              Cuenta de cargo
            </label>
            {cuentas.length > 0 ? (
              <select
                id="cuentaId"
                className="form-select"
                value={cuentaId}
                onChange={(e) => setCuentaId(e.target.value)}
                required
              >
                {cuentas.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    Cuenta #{c.id} ({c.numeroCuenta}) · Saldo: ${Number(c.saldo).toFixed(2)} · {c.estatus}
                  </option>
                ))}
              </select>
            ) : (
              <div className="alert alert-warning">No tienes cuentas asociadas.</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="referenciaPago">
              {esTelefono ? 'Número telefónico (10 dígitos)' : 'Número de referencia'}
            </label>
            <input
              id="referenciaPago"
              type="text"
              maxLength={esTelefono ? 10 : 60}
              className={`form-input ${
                refLimpia ? (refInvalida ? 'input-error' : 'input-valid') : ''
              }`}
              placeholder={esTelefono ? '5551234567' : 'Ingresa tu referencia de pago'}
              value={referenciaPago}
              onChange={(e) =>
                setReferenciaPago(
                  esTelefono ? e.target.value.replace(/\D/g, '').slice(0, 10) : e.target.value
                )
              }
              required
            />
            {refLimpia && (
              <div
                className={`field-feedback ${
                  refInvalida ? 'field-feedback-error' : 'field-feedback-valid'
                }`}
              >
                <span>{refInvalida ? '✗' : '✓'}</span>
                <span>
                  {refInvalida
                    ? 'El número telefónico debe tener exactamente 10 dígitos.'
                    : 'Referencia válida.'}
                </span>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            style={{ marginTop: '8px' }}
            disabled={submitting || !producto || !refLimpia || refInvalida || !cuentaId}
          >
            {submitting ? 'Procesando pago...' : 'Pagar ahora'}
          </button>
        </form>
      </div>
    </div>
  );
}
