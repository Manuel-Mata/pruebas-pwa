import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import VideoFondo from '../components/VideoFondo';
import { IconEye, IconEyeOff, IconBolt, IconShieldCheck, IconReceipt } from '../components/Icons';

export default function Login() {
  const { login, sessionAlert, clearSessionAlert } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [correo, setCorreo] = useState(location.state?.correo || '');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const registeredMsg = location.state?.registeredMsg || '';
  const formValido = correo.trim().length > 0 && password.length > 0;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!formValido) return;
    setError('');
    clearSessionAlert();
    setLoading(true);
    try {
      await login(correo, password);
      navigate('/verify-otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-split">
        <div className="auth-card" style={{ margin: 0 }}>
          <div style={{ marginBottom: '20px' }}>
            <span className="badge badge-ADMIN" style={{ marginBottom: '8px' }}>
              GestoPago · Paso 1 de 2
            </span>
            <h1 style={{ margin: '0 0 6px', fontSize: '1.35rem', fontWeight: 700 }}>
              Iniciar sesión
            </h1>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              Ingresa tus credenciales para recibir tu código de verificación OTP por correo.
            </p>
          </div>

          {registeredMsg && <div className="alert alert-success">{registeredMsg}</div>}
          {sessionAlert && <div className="alert alert-info">{sessionAlert}</div>}
          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="correo">
                Correo electrónico
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </span>
                <input
                  id="correo"
                  type="email"
                  autoComplete="username"
                  className="form-input has-left-icon"
                  placeholder="usuario@correo.com"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  required
                  autoFocus
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">
                Contraseña
              </label>
              <div className="input-with-icon">
                <span className="input-icon-left" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  id="password"
                  type={mostrarPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="form-input has-left-icon has-right-icon"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-icon-right"
                  onClick={() => setMostrarPassword((v) => !v)}
                  aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {mostrarPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              style={{ marginTop: '8px' }}
              disabled={loading || !formValido}
            >
              {loading ? 'Enviando código OTP...' : 'Iniciar sesión'}
            </button>
          </form>

          <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            ¿Aún no tienes cuenta?{' '}
            <Link to="/registro" style={{ color: 'var(--primary)', fontWeight: 700 }}>
              Registrarse
            </Link>
          </div>
        </div>

        <VideoFondo
          src="/videos/fondo-gestopago.mp4"
          poster="/videos/fondo-gestopago-poster.jpg"
          className="login-marketing"
        >
          <span className="login-eyebrow">— TU DINERO, SIN VUELTAS</span>
          <h2 className="login-headline">
            Paga tus servicios <span className="highlight">sin complicaciones</span>.
          </h2>
          <p className="login-marketing-sub">
            GestoPago reúne tus recargas, pagos de servicios y comprobantes en un solo lugar,
            protegido con verificación en dos pasos en cada inicio de sesión.
          </p>

          <div className="login-features">
            <div className="login-feature">
              <span className="login-feature-icon"><IconBolt size={16} /></span>
              <span>Recargas y pagos de servicios en segundos.</span>
            </div>
            <div className="login-feature">
              <span className="login-feature-icon"><IconShieldCheck size={16} /></span>
              <span>Código de verificación OTP en cada inicio de sesión.</span>
            </div>
            <div className="login-feature">
              <span className="login-feature-icon"><IconReceipt size={16} /></span>
              <span>Historial y comprobantes descargables al instante.</span>
            </div>
          </div>

          <div className="login-footer-tags">
            <span>Servicios</span>
            <span>·</span>
            <span>Recargas</span>
            <span>·</span>
            <span>Pagos con referencia</span>
          </div>
        </VideoFondo>
      </div>
    </div>
  );
}
