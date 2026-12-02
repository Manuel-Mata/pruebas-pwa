import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { IconCheck, IconInfo, IconChevronLeft } from '../components/Icons';

export default function VerifyOtp() {
  const { pendingEmail, pendingMetodo, canResendOtp, resendOtp, verifyOtp } = useAuth();
  const esTotp = pendingMetodo === 'TOTP';
  const navigate = useNavigate();

  const [correo, setCorreo] = useState(pendingEmail);
  const [codigo, setCodigo] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(30);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (!pendingEmail && !correo) {
    return <Navigate to="/login" replace />;
  }

  function handleCodigoChange(valor) {
    const limpio = valor.replace(/\D/g, '').slice(0, 6);
    setCodigo(limpio);
  }

  function handlePaste(e) {
    const texto = e.clipboardData.getData('text') || '';
    const soloDigitos = texto.replace(/\D/g, '').slice(0, 6);
    if (soloDigitos) {
      e.preventDefault();
      setCodigo(soloDigitos);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (codigo.length !== 6) return;
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await verifyOtp(correo, codigo);
      navigate('/inicio', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError('');
    setInfo('');
    setResending(true);
    try {
      await resendOtp();
      setCodigo('');
      setCooldown(60);
      setInfo('Se envió un nuevo código de 6 dígitos a tu correo.');
    } catch (err) {
      setError(err.message);
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <span className="badge badge-ADMIN" style={{ marginBottom: '8px' }}>
          Verificación 2FA · Paso 2 de 2
        </span>
        <h1 style={{ margin: '0 0 6px', fontSize: '1.35rem', fontWeight: 700 }}>
          Código de verificación
        </h1>
        <p style={{ margin: '0 0 20px', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
          {esTotp ? (
            <>Abre <strong>Google Authenticator</strong> e ingresa el código de 6 dígitos de GestoPago para <strong>{correo}</strong>.</>
          ) : (
            <>Ingresa el código numérico de 6 dígitos enviado a <strong>{correo}</strong> (válido por 5 minutos, máximo 3 intentos).</>
          )}
        </p>

        {info && <div className="alert alert-success">{info}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="otp-correo">
              Correo destino
            </label>
            <input
              id="otp-correo"
              type="email"
              className="form-input"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              readOnly={Boolean(pendingEmail)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="otp-codigo">
              {esTotp ? 'Código de Google Authenticator (6 dígitos)' : 'Código OTP (6 dígitos)'}
            </label>
            <input
              id="otp-codigo"
              type="text"
              inputMode="numeric"
              maxLength={6}
              className={`form-input otp-input ${codigo.length === 6 ? 'input-valid' : ''}`}
              placeholder="000000"
              value={codigo}
              onChange={(e) => handleCodigoChange(e.target.value)}
              onPaste={handlePaste}
              required
              autoFocus
            />
            <div
              className={`field-feedback ${
                codigo.length === 6 ? 'field-feedback-valid' : ''
              }`}
              style={{ color: codigo.length === 6 ? 'var(--success)' : 'var(--text-muted)' }}
            >
              <span>{codigo.length === 6 ? <IconCheck size={14} /> : <IconInfo size={14} />}</span>
              <span>
                {codigo.length === 6
                  ? 'Código de 6 dígitos completo.'
                  : `Faltan ${6 - codigo.length} dígito(s) numéricos. Puedes pegar el código completo.`}
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={loading || codigo.length !== 6}
          >
            {loading ? 'Verificando código...' : 'Verificar'}
          </button>
        </form>

        {canResendOtp && !esTotp && (
          <div style={{ marginTop: '14px', textAlign: 'center' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleResend}
              disabled={resending || cooldown > 0}
            >
              {resending
                ? 'Reenviando...'
                : cooldown > 0
                ? `Reenviar código en ${cooldown}s`
                : 'Reenviar código OTP'}
            </button>
          </div>
        )}

        <div style={{ marginTop: '18px', textAlign: 'center', fontSize: '0.86rem' }}>
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <IconChevronLeft size={14} /> Volver a iniciar sesión
          </Link>
        </div>
      </div>
    </div>
  );
}
