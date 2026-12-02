import { useEffect, useMemo, useState } from 'react';
import authApi, { extraerMensajeError } from '../api/authApi';
import PasswordChecklist from '../components/PasswordChecklist';
import { IconEye, IconEyeOff } from '../components/Icons';
import { evaluarPassword } from '../utils/validators';

export default function Perfil() {
  const [perfil, setPerfil] = useState(null);
  const [cuentas, setCuentas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNueva, setPasswordNueva] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mostrarPwd, setMostrarPwd] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdError, setPwdError] = useState('');

  useEffect(() => {
    let activo = true;
    async function cargar() {
      setLoading(true);
      setError('');
      try {
        const [rPerfil, rCuentas] = await Promise.all([
          authApi.get('/clientes/me'),
          authApi.get('/cuentas/me'),
        ]);
        if (!activo) return;
        setPerfil(rPerfil.data?.datos || rPerfil.data);
        setCuentas(rCuentas.data?.datos || rCuentas.data || []);
      } catch (err) {
        if (activo) setError(extraerMensajeError(err, 'No se pudo cargar tu perfil.'));
      } finally {
        if (activo) setLoading(false);
      }
    }
    cargar();
    return () => {
      activo = false;
    };
  }, []);

  const pwdEval = useMemo(
    () => evaluarPassword(passwordNueva, confirmPassword),
    [passwordNueva, confirmPassword]
  );

  async function handleCambiarPassword(e) {
    e.preventDefault();
    if (!pwdEval.allValid || !passwordActual) return;
    setPwdError('');
    setPwdMsg('');
    setPwdLoading(true);
    try {
      await authApi.patch('/clientes/me/password', {
        passwordActual,
        passwordNueva,
      });
      setPasswordActual('');
      setPasswordNueva('');
      setConfirmPassword('');
      setPwdMsg('Contraseña actualizada correctamente.');
    } catch (err) {
      setPwdError(extraerMensajeError(err, 'No se pudo actualizar la contraseña.'));
    } finally {
      setPwdLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card">Cargando información de tu perfil...</div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Mi Perfil</h1>
          <p className="page-subtitle">
            Consulta tus datos registrados y tus cuentas. Por políticas de seguridad, tus datos personales solo pueden ser modificados por un Administrador.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {perfil && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <h2 className="section-title" style={{ marginTop: 0 }}>Datos del Titular (Solo lectura)</h2>
          <dl className="ticket-grid">
            <div>
              <dt>Nombre completo</dt>
              <dd>
                {[perfil.nombre, perfil.segundoNombre, perfil.apellidoPaterno, perfil.apellidoMaterno]
                  .filter(Boolean)
                  .join(' ')}
              </dd>
            </div>
            <div>
              <dt>Correo electrónico</dt>
              <dd>{perfil.correo}</dd>
            </div>
            <div>
              <dt>CURP</dt>
              <dd className="mono">{perfil.curp}</dd>
            </div>
            <div>
              <dt>RFC</dt>
              <dd className="mono">{perfil.rfc}</dd>
            </div>
            <div>
              <dt>Fecha de nacimiento</dt>
              <dd>{perfil.fechaNacimiento}</dd>
            </div>
            <div>
              <dt>Teléfono móvil / alterno</dt>
              <dd>
                {perfil.telefonoMovil}
                {perfil.telefonoAlterno ? ` / ${perfil.telefonoAlterno}` : ''}
              </dd>
            </div>
            <div>
              <dt>Ocupación / Puesto</dt>
              <dd>
                {perfil.ocupacion || '—'} · {perfil.puesto || '—'}
              </dd>
            </div>
            <div>
              <dt>Rango salarial / Empresa</dt>
              <dd>
                {perfil.rangoSalarial || '—'} · {perfil.empresa || 'Sin empresa'}
              </dd>
            </div>
            {perfil.domicilio && (
              <div style={{ gridColumn: '1 / -1' }}>
                <dt>Domicilio registrado</dt>
                <dd>
                  {perfil.domicilio.calle} #{perfil.domicilio.numeroExterior}
                  {perfil.domicilio.numeroInterior ? ` Int. ${perfil.domicilio.numeroInterior}` : ''}, Col.{' '}
                  {perfil.domicilio.colonia}, {perfil.domicilio.municipio}, {perfil.domicilio.estado}, CP{' '}
                  {perfil.domicilio.cp}
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}

      <div className="card" style={{ marginBottom: '20px' }}>
        <h2 className="section-title" style={{ marginTop: 0 }}>Mis Cuentas</h2>
        {cuentas.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>No tienes cuentas registradas.</p>
        ) : (
          <div className="kpi-grid" style={{ marginBottom: 0 }}>
            {cuentas.map((c) => (
              <div key={c.numeroCuenta} className="card" style={{ background: 'var(--surface-muted)', boxShadow: 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mono" style={{ fontWeight: 700 }}>
                    No. {c.numeroCuenta}
                  </span>
                  <span className={`badge badge-${c.estatus}`}>{c.estatus}</span>
                </div>
                <div className="kpi-value" style={{ color: 'var(--primary)' }}>
                  ${Number(c.saldo ?? 0).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="section-title" style={{ marginTop: 0 }}>Cambiar mi contraseña</h2>
        {pwdMsg && <div className="alert alert-success">{pwdMsg}</div>}
        {pwdError && <div className="alert alert-error">{pwdError}</div>}

        <form onSubmit={handleCambiarPassword} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="pwd-actual">
                Contraseña actual *
              </label>
              <input
                id="pwd-actual"
                type={mostrarPwd ? 'text' : 'password'}
                autoComplete="current-password"
                className="form-input"
                value={passwordActual}
                onChange={(e) => setPasswordActual(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="pwd-nueva">
                Nueva contraseña *
              </label>
              <div className="input-with-icon">
                <input
                  id="pwd-nueva"
                  type={mostrarPwd ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="form-input has-right-icon"
                  value={passwordNueva}
                  onChange={(e) => setPasswordNueva(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-icon-right"
                  onClick={() => setMostrarPwd((v) => !v)}
                >
                  {mostrarPwd ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="pwd-confirm">
                Confirmar nueva contraseña *
              </label>
              <input
                id="pwd-confirm"
                type={mostrarPwd ? 'text' : 'password'}
                autoComplete="new-password"
                className="form-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <PasswordChecklist checks={pwdEval.checks} />

          <button
            type="submit"
            className="btn btn-primary"
            disabled={pwdLoading || !passwordActual || !pwdEval.allValid}
          >
            {pwdLoading ? 'Actualizando...' : 'Actualizar contraseña'}
          </button>
        </form>
      </div>
    </div>
  );
}
