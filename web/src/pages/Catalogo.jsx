import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCompras } from '../hooks/useCompras';
import ServiceIcon, { detectarCategoria } from '../utils/serviceIcons';

const ITEMS_POR_PAGINA = 12;

const RANGOS_PRECIO = [
  { id: 'any', label: 'Cualquier precio' },
  { id: '0-50', label: 'Hasta $50' },
  { id: '50-150', label: '$50 a $150' },
  { id: '150-500', label: '$150 a $500' },
  { id: '500+', label: 'Más de $500' },
  { id: 'variable', label: 'Importe variable' },
];

function enRango(precio, rangoId) {
  const esVariable = precio === null || precio === undefined || Number(precio) === 0;
  switch (rangoId) {
    case 'any':
      return true;
    case 'variable':
      return esVariable;
    case '0-50':
      return !esVariable && Number(precio) <= 50;
    case '50-150':
      return !esVariable && Number(precio) > 50 && Number(precio) <= 150;
    case '150-500':
      return !esVariable && Number(precio) > 150 && Number(precio) <= 500;
    case '500+':
      return !esVariable && Number(precio) > 500;
    default:
      return true;
  }
}

export default function Catalogo() {
  const { listarCatalogo } = useCompras();

  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [rangoPrecio, setRangoPrecio] = useState('any');
  const [pagina, setPagina] = useState(1);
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

  const productosConCategoria = useMemo(
    () =>
      productos.map((p) => ({
        ...p,
        _categoria: detectarCategoria(p.servicio, p.tipoFront),
      })),
    [productos]
  );

  const categorias = useMemo(() => {
    const mapa = new Map();
    for (const p of productosConCategoria) {
      const cat = p._categoria;
      if (!mapa.has(cat.tipo)) {
        mapa.set(cat.tipo, { tipo: cat.tipo, label: cat.label, count: 0 });
      }
      mapa.get(cat.tipo).count += 1;
    }
    return Array.from(mapa.values()).sort((a, b) => b.count - a.count);
  }, [productosConCategoria]);

  const conteoRangos = useMemo(() => {
    const conteos = {};
    for (const r of RANGOS_PRECIO) {
      conteos[r.id] = productosConCategoria.filter((p) => enRango(p.precio, r.id)).length;
    }
    return conteos;
  }, [productosConCategoria]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productosConCategoria.filter((p) => {
      if (categoriaFiltro && p._categoria.tipo !== categoriaFiltro) return false;
      if (!enRango(p.precio, rangoPrecio)) return false;
      if (!q) return true;
      return (
        (p.producto || '').toLowerCase().includes(q) ||
        (p.servicio || '').toLowerCase().includes(q) ||
        String(p.idProducto).includes(q)
      );
    });
  }, [productosConCategoria, busqueda, categoriaFiltro, rangoPrecio]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / ITEMS_POR_PAGINA));
  const paginaSegura = Math.min(pagina, totalPaginas);
  const inicio = (paginaSegura - 1) * ITEMS_POR_PAGINA;
  const paginaActual = filtrados.slice(inicio, inicio + ITEMS_POR_PAGINA);

  function cambiarFiltro(fn) {
    return (...args) => {
      fn(...args);
      setPagina(1);
    };
  }

  const numerosPagina = useMemo(() => {
    const nums = [];
    const max = totalPaginas;
    const actual = paginaSegura;
    nums.push(1);
    if (actual > 3) nums.push('...');
    for (let n = actual - 1; n <= actual + 1; n++) {
      if (n > 1 && n < max) nums.push(n);
    }
    if (actual < max - 2) nums.push('...');
    if (max > 1) nums.push(max);
    return nums;
  }, [paginaSegura, totalPaginas]);

  return (
    <div className="container-wide">
      <div className="page-header">
        <div>
          <h1 className="page-title">Servicios</h1>
          <p className="page-subtitle">
            {loading
              ? 'Cargando catálogo...'
              : `Mostrando ${filtrados.length === 0 ? 0 : inicio + 1}–${Math.min(inicio + ITEMS_POR_PAGINA, filtrados.length)} de ${filtrados.length} servicios`}
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 260px) 1fr', gap: '22px', alignItems: 'start' }}>
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="card">
            <h3 style={{ margin: '0 0 10px', fontSize: '0.92rem' }}>Buscar</h3>
            <input
              type="text"
              className="form-input"
              placeholder="Nombre del servicio, producto o #ID"
              value={busqueda}
              onChange={cambiarFiltro((e) => setBusqueda(e.target.value))}
            />
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 10px', fontSize: '0.92rem' }}>Categoría</h3>
            <div className="chips-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <button
                type="button"
                className={`chip ${categoriaFiltro === '' ? 'chip-active' : ''}`}
                style={{ justifyContent: 'space-between' }}
                onClick={cambiarFiltro(() => setCategoriaFiltro(''))}
              >
                <span>Todas</span>
                <span className="chip-count">{productosConCategoria.length}</span>
              </button>
              {categorias.map((cat) => (
                <button
                  key={cat.tipo}
                  type="button"
                  className={`chip ${categoriaFiltro === cat.tipo ? 'chip-active' : ''}`}
                  style={{ justifyContent: 'space-between' }}
                  onClick={cambiarFiltro(() => setCategoriaFiltro(cat.tipo))}
                >
                  <span>{cat.label}</span>
                  <span className="chip-count">{cat.count}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 10px', fontSize: '0.92rem' }}>Precio</h3>
            <div className="price-filter-list">
              {RANGOS_PRECIO.map((r) => (
                <label key={r.id} className="price-filter-option">
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="radio"
                      name="rangoPrecio"
                      checked={rangoPrecio === r.id}
                      onChange={cambiarFiltro(() => setRangoPrecio(r.id))}
                    />
                    {r.label}
                  </span>
                  <span className="price-filter-count">{conteoRangos[r.id] ?? 0}</span>
                </label>
              ))}
            </div>
          </div>
        </aside>

        <div>
          {!loading && filtrados.length === 0 ? (
            <div className="card">No se encontraron servicios con ese criterio.</div>
          ) : (
            <div className="grid-catalogo">
              {paginaActual.map((p) => {
                const esVariable = p.precio === null || p.precio === undefined || Number(p.precio) === 0;
                return (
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
                      {esVariable ? (
                        <span className="price" style={{ fontSize: '0.95rem' }}>Importe variable</span>
                      ) : (
                        <span className="price">${Number(p.precio).toFixed(2)}</span>
                      )}
                      <Link
                        to={`/comprar/${p.idProducto}`}
                        state={{ producto: p }}
                        className="btn btn-primary btn-sm"
                      >
                        Comprar
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!loading && filtrados.length > 0 && (
            <div className="pagination-bar">
              <button
                type="button"
                className="page-btn"
                disabled={paginaSegura === 1}
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
              >
                Anterior
              </button>
              {numerosPagina.map((n, idx) =>
                n === '...' ? (
                  <span key={`dots-${idx}`} style={{ padding: '0 4px', color: 'var(--text-muted)' }}>
                    …
                  </span>
                ) : (
                  <button
                    key={n}
                    type="button"
                    className={`page-btn ${n === paginaSegura ? 'page-btn-active' : ''}`}
                    onClick={() => setPagina(n)}
                  >
                    {n}
                  </button>
                )
              )}
              <button
                type="button"
                className="page-btn"
                disabled={paginaSegura === totalPaginas}
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
              >
                Siguiente
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
