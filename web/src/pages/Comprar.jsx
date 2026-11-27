import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCompras } from '../hooks/useCompras';

function generarUpc() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `upc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function Comprar() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const { obtenerProducto, obtenerCuentasCliente, realizarCompra } = useCompras();

  const [producto, setProducto] = useState(location.state?.producto || null);
  const [cuentas, setCuentas] = useState([]);
  const [cuentaId, setCuentaId] = useState('');
  const [referenciaPago, setReferenciaPago] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(() => generarUpc());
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
          producto ? Promise.resolve(producto) : obtenerProducto(id),
          user?.cid ? obtenerCuentasCliente(user.cid) : Promise.resolve([]),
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
  }, [id, user?.cid, obtenerProducto, obtenerCuentasCliente]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!producto) return;
    setError('');
    setResultado(null);
    setSubmitting(true);
    try {
      const resp = await realizarCompra({
        cuentaId: Number(cuentaId),
        idServicio: producto.idServicio,
        idProducto: producto.idProducto,
        referenciaPago: referenciaPago.trim(),
        idempotencyKey: idempotencyKey.trim(),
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
        <div className="card">Cargando información del producto y cuentas...</div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '720px' }}>
      <div style={{ marginBottom: '16px' }}>
        <Link to="/catalogo" style={{ color: 'var(--accent)', fontWeight: 600, fontSize: '0.9rem' }}>
          ← Volver al catálogo
        </Link>
      </div>

      {producto && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px' }}>
            <div>
              <span className="badge badge-neutral" style={{ marginBottom: '8px' }}>
                {producto.servicio}
              </span>
              <h1 style={{ margin: '0 0 6px', fontSize: '1.45rem' }}>{producto.producto}</h1>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                ID Producto: {producto.idProducto} · ID Servicio: {producto.idServicio}
              </p>
            </div>
            <div className="price">${Number(producto.precio ?? 0).toFixed(2)}</div>
          </div>
          {producto.legend && (
            <p style={{ marginTop: '14px', marginBottom: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              {producto.legend}
            </p>
          )}
        </div>
      )}

      <div className="card">
        <h2 style={{ margin: '0 0 16px', fontSize: '1.15rem' }}>Confirmar compra</h2>

        {error && <div className="alert alert-error">{error}</div>}

        {resultado && (
          <div className={`alert ${resultado.estado === 'EXITOSA' ? 'alert-success' : 'alert-info'}`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <strong>Movimiento #{resultado.id} registrado</strong>
              <span className={`badge badge-${resultado.estado}`}>{resultado.estado}</span>
            </div>
            <div>UPC: <span className="mono">{resultado.upc}</span></div>
            <div>Monto: <strong>${Number(resultado.monto ?? 0).toFixed(2)}</strong></div>
            {resultado.mensaje && <div>Detalle: {resultado.mensaje}</div>}
            <div style={{ marginTop: '10px' }}>
              <Link to="/historial" style={{ fontWeight: 700, textDecoration: 'underline' }}>
                Ver en historial →
              </Link>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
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
              <input
                id="cuentaId"
                type="number"
                className="form-input"
                placeholder="ID de tu cuenta"
                value={cuentaId}
                onChange={(e) => setCuentaId(e.target.value)}
                required
              />
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="referenciaPago">
              {producto?.tipoFront === 1 ? 'Número telefónico' : 'Número de referencia'}
            </label>
            <input
              id="referenciaPago"
              type="text"
              className="form-input"
              placeholder={producto?.tipoFront === 1 ? '5551234567' : 'Referencia de pago'}
              value={referenciaPago}
              onChange={(e) => setReferenciaPago(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="upc">
              Llave de idempotencia (UPC)
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                id="upc"
                type="text"
                className="form-input mono"
                value={idempotencyKey}
                onChange={(e) => setIdempotencyKey(e.target.value)}
                required
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIdempotencyKey(generarUpc())}
              >
                Nuevo UUID
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting || !producto}>
            {submitting ? 'Procesando compra...' : 'Pagar ahora'}
          </button>
        </form>
      </div>
    </div>
  );
}
