import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCompras } from '../hooks/useCompras';
import ServiceIcon from '../utils/serviceIcons';

export default function Catalogo() {
  const { listarCatalogo } = useCompras();

  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [servicioFiltro, setServicioFiltro] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    async function cargar() {
      setLoading(true);
      setError('');
      try {
        const lista = await listarCatalogo();
        if (activo) setProductos(lista);
      } catch (err) {
        if (activo) setError(err.message);
      } finally {
        if (activo) setLoading(false);
      }
    }
    cargar();
    return () => {
      activo = false;
    };
  }, [listarCatalogo]);

  const servicios = useMemo(() => {
    const mapa = new Map();
    for (const p of productos) {
      if (p.idServicio && !mapa.has(p.idServicio)) {
        mapa.set(p.idServicio, p.servicio || `Servicio ${p.idServicio}`);
      }
    }
    return Array.from(mapa.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [productos]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter((p) => {
      if (servicioFiltro && String(p.idServicio) !== servicioFiltro) return false;
      if (!q) return true;
      return (
        (p.producto || '').toLowerCase().includes(q) ||
        (p.servicio || '').toLowerCase().includes(q) ||
        String(p.idProducto).includes(q)
      );
    });
  }, [productos, busqueda, servicioFiltro]);

  return (
    <div className="container-wide">
      <div className="page-header">
        <div>
          <h1 className="page-title">Catálogo de Servicios y Recargas</h1>
          <p className="page-subtitle">
            {loading
              ? 'Cargando catálogo desde MongoDB...'
              : `${filtrados.length} producto(s) mostrados de ${productos.length} disponibles`}
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="filters-bar">
        <input
          type="text"
          className="form-input"
          style={{ maxWidth: '360px' }}
          placeholder="Buscar por producto, servicio o #ID..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />

        <select
          className="form-select"
          style={{ maxWidth: '280px' }}
          value={servicioFiltro}
          onChange={(e) => setServicioFiltro(e.target.value)}
        >
          <option value="">Todos los servicios</option>
          {servicios.map(([id, nombre]) => (
            <option key={id} value={String(id)}>
              {nombre} (#{id})
            </option>
          ))}
        </select>
      </div>

      {!loading && filtrados.length === 0 ? (
        <div className="card">No se encontraron productos con ese criterio.</div>
      ) : (
        <div className="grid-catalogo">
          {filtrados.slice(0, 60).map((p) => (
            <div key={`${p.idServicio}-${p.idProducto}`} className="card product-card">
              <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                <ServiceIcon servicio={p.servicio} tipoFront={p.tipoFront} size="md" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px', marginBottom: '6px' }}>
                    <span className="badge badge-ADMIN">{p.servicio}</span>
                    <span className="mono" style={{ color: 'var(--text-muted)' }}>
                      #{p.idProducto}
                    </span>
                  </div>
                  <h3 style={{ margin: '0 0 4px', fontSize: '1.02rem' }}>{p.producto}</h3>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {p.tipoFront === 1 ? 'Recarga telefónica' : 'Pago con referencia'}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', paddingTop: '8px', borderTop: '1px solid var(--border)' }}>
                <span className="price">${Number(p.precio ?? 0).toFixed(2)}</span>
                <Link
                  to={`/comprar/${p.idProducto}`}
                  state={{ producto: p }}
                  className="btn btn-primary btn-sm"
                >
                  Comprar
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {filtrados.length > 60 && (
        <p style={{ marginTop: '18px', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
          Mostrando los primeros 60 productos. Usa el buscador o filtro por servicio para refinar.
        </p>
      )}
    </div>
  );
}
