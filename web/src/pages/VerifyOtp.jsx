import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function VerifyOtp() {
  const { pendingEmail, verifyOtp } = useAuth();
  const navigate = useNavigate();

  const [correo, setCorreo] = useState(pendingEmail);
  const [codigo, setCodigo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!pendingEmail && !correo) {
    return <Navigate to="/login" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await verifyOtp(correo, codigo.trim());
      navigate('/catalogo', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1 style={{ margin: '0 0 6px', fontSize: '1.5rem' }}>Verificar código OTP</h1>
        <p style={{ margin: '0 0 22px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Paso 2 de 2 · Revisa tu bandeja de Mailpit e ingresa el código de 6 dígitos.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="otp-correo">
              Correo
            </label>
            <input
              id="otp-correo"
              type="email"
              className="form-input"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="otp-codigo">
              Código de 6 dígitos
            </label>
            <input
              id="otp-codigo"
              type="text"
              inputMode="numeric"
              maxLength={6}
              className="form-input otp-input"
              placeholder="000000"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
              required
              autoFocus
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={loading || codigo.length !== 6}
          >
            {loading ? 'Verificando...' : 'Verificar e ingresar'}
          </button>
        </form>

        <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '0.88rem' }}>
          <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>
            ← Volver a iniciar sesión
          </Link>
        </div>
      </div>
    </div>
  );
}
