import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import authApi, { extraerMensajeError } from '../api/authApi';
import { useCompras } from '../hooks/useCompras';
import VideoFondo from '../components/VideoFondo';
import { IconReceipt, IconClock, IconGrid, IconRefresh, IconEye, IconEyeOff } from '../components/Icons';

export default function Inicio() {
  const { obtenerCuentasCliente } = useCompras();

  const [perfil, setPerfil] = useState(null);
  const [cuentas, setCuentas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mostrarSaldo, setMostrarSaldo] = useState(true);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [rPerfil, listaCuentas] = await Promise.all([
        authApi.get('/clientes/me'),
        obtenerCuentasCliente(),
      ]);
      setPerfil(rPerfil.data?.datos || rPerfil.data);
      setCuentas(listaCuentas || []);
    } catch (err) {
      setError(extraerMensajeError(err, 'No se pudo cargar tu información.'));
    } finally {
      setLoading(false);
    }
  }, [obtenerCuentasCliente]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cuentaPrincipal = cuentas[0];
  const nombreMostrar = perfil?.nombre || '';

  function enmascarar(numeroCuenta) {
    if (!numeroCuenta) return '—';
    const str = String(numeroCuenta);
    return str.length > 4 ? `**** ${str.slice(-4)}` : str;
  }

  return (
    <div className="container-wide">
      <VideoFondo
        src="/videos/fondo-gestopago.mp4"
        poster="/videos/fondo-gestopago-poster.jpg"
        className="inicio-hero"
        expandOnScroll
      >
        <span className="inicio-hero-eyebrow">— GESTOPAGO</span>
        <h1 className="inicio-hero-titulo">
          Hola{nombreMostrar ? `, ${nombreMostrar}` : ''}. Tus pagos, en un solo lugar.
        </h1>
        <p className="inicio-hero-sub">
          Consulta tu saldo, paga tus servicios y revisa tu historial sin complicaciones.
        </p>
        <div className="inicio-hero-acciones">
          <Link to="/catalogo" className="inicio-hero-btn-primary">
            <IconReceipt size={18} /> Pagar un servicio
          </Link>
          <Link to="/historial" className="inicio-hero-btn-secundario">
            <IconClock size={18} /> Ver historial
          </Link>
        </div>
      </VideoFondo>

      {error && <div className="alert alert-error">{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(220px, 1fr)', gap: '20px', alignItems: 'start' }}>
        <div>
          <div className="balance-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
              <div>
                <span className="balance-label">
                  Saldo en cuenta {cuentaPrincipal ? `· ${nombreMostrar}` : ''}
                </span>
              </div>
              <button
                type="button"
                className="balance-toggle"
                onClick={() => setMostrarSaldo((v) => !v)}
              >
                {mostrarSaldo ? (<><IconEyeOff size={14} /> Ocultar</>) : (<><IconEye size={14} /> Mostrar</>)}
              </button>
            </div>

            <div className="balance-amount">
              {loading
                ? '...'
                : mostrarSaldo
                ? `$${Number(cuentaPrincipal?.saldo ?? 0).toFixed(2)} MXN`
                : '••••••'}
            </div>

            <div className="balance-cuenta">
              Cuenta {cuentaPrincipal ? enmascarar(cuentaPrincipal.numeroCuenta) : '—'}
            </div>
          </div>

          <Link to="/catalogo" className="btn btn-primary btn-block" style={{ marginTop: '16px', padding: '14px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <IconReceipt size={16} /> Pagar un servicio
          </Link>
        </div>

        <div>
          <h3 style={{ margin: '0 0 10px', fontSize: '0.95rem', color: 'var(--text-muted)' }}>Accesos</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <Link to="/catalogo" className="quick-access-card">
              <span className="quick-access-icon"><IconGrid size={18} /></span>
              <span>Servicios</span>
            </Link>
            <Link to="/historial" className="quick-access-card">
              <span className="quick-access-icon"><IconClock size={18} /></span>
              <span>Historial</span>
            </Link>
            <button type="button" className="quick-access-card" onClick={cargar} disabled={loading}>
              <span className="quick-access-icon"><IconRefresh size={18} /></span>
              <span>{loading ? 'Actualizando...' : 'Actualizar saldo'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
