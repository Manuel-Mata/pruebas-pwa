import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import authApi, { extraerErroresCampos, extraerMensajeError } from '../api/authApi';
import PasswordChecklist from '../components/PasswordChecklist';
import {
  contarPalabras,
  evaluarPassword,
  validarCorreo,
  validarCp,
  validarCurp,
  validarMayoriaEdad,
  validarNombreCampo,
  validarRfc,
  validarTelefono,
  validarTextoLibre,
} from '../utils/validators';

const INITIAL_FORM = {
  nombre: '',
  segundoNombre: '',
  apellidoPaterno: '',
  apellidoMaterno: '',
  fechaNacimiento: '',
  sexo: 'HOMBRE',
  nacionalidad: 'MEXICANA',
  estadoCivil: 'SOLTERO',
  curp: '',
  rfc: '',
  correo: '',
  telefonoMovil: '',
  telefonoAlterno: '',
  ocupacionId: '',
  puestoId: '',
  rangoSalarialId: '',
  empresa: '',
  cp: '',
  colonia: '',
  municipio: '',
  estado: '',
  calle: '',
  numeroExterior: '',
  numeroInterior: '',
  password: '',
  confirmPassword: '',
};

export default function Registro({ embedded = false, onSuccess }) {
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);
  const [ocupaciones, setOcupaciones] = useState([]);
  const [puestos, setPuestos] = useState([]);
  const [rangos, setRangos] = useState([]);
  const [coloniasPostali, setColoniasPostali] = useState([]);
  const [cpLoading, setCpLoading] = useState(false);
  const [cpMsg, setCpMsg] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  useEffect(() => {
    let activo = true;
    async function cargarCatalogos() {
      try {
        const [rOcup, rPue, rRan] = await Promise.all([
          authApi.get('/catalogos/ocupaciones'),
          authApi.get('/catalogos/puestos'),
          authApi.get('/catalogos/rangos-salariales'),
        ]);
        if (!activo) return;
        const lOcup = rOcup.data?.datos || rOcup.data || [];
        const lPue = rPue.data?.datos || rPue.data || [];
        const lRan = rRan.data?.datos || rRan.data || [];
        setOcupaciones(lOcup);
        setPuestos(lPue);
        setRangos(lRan);
        setForm((prev) => ({
          ...prev,
          ocupacionId: lOcup[0]?.id ? String(lOcup[0].id) : '',
          puestoId: lPue[0]?.id ? String(lPue[0].id) : '',
          rangoSalarialId: lRan[0]?.id ? String(lRan[0].id) : '',
        }));
      } catch {
        // Silencioso; se mostrará si el usuario intenta enviar sin catálogos
      }
    }
    cargarCatalogos();
    return () => {
      activo = false;
    };
  }, []);

  async function consultarCp(cpValor) {
    if (!/^\d{5}$/.test(cpValor)) return;
    setCpLoading(true);
    setCpMsg('');
    try {
      const { data } = await authApi.post('/catalogos/codigo-postal', { cp: cpValor });
      const info = data?.datos || data;
      const listaColonias = info?.colonias || [];
      setColoniasPostali(listaColonias);
      setForm((prev) => ({
        ...prev,
        estado: info?.estado || '',
        municipio: info?.municipio || '',
        colonia: listaColonias[0] || '',
      }));
      setCpMsg(`✓ CP ${cpValor}: ${info?.municipio}, ${info?.estado} (${listaColonias.length} colonias)`);
    } catch (err) {
      setColoniasPostali([]);
      setForm((prev) => ({ ...prev, estado: '', municipio: '', colonia: '' }));
      setCpMsg(extraerMensajeError(err, 'No encontramos información para ese código postal.'));
    } finally {
      setCpLoading(false);
    }
  }

  function updateField(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    if (serverFieldErrors[campo]) {
      setServerFieldErrors((prev) => {
        const copia = { ...prev };
        delete copia[campo];
        return copia;
      });
    }
    if (campo === 'cp') {
      const limpio = valor.replace(/\D/g, '').slice(0, 5);
      setForm((prev) => ({ ...prev, cp: limpio }));
      if (limpio.length === 5) {
        consultarCp(limpio);
      } else {
        setColoniasPostali([]);
        setCpMsg('');
      }
    }
  }

  const pwdEval = useMemo(
    () => evaluarPassword(form.password, form.confirmPassword),
    [form.password, form.confirmPassword]
  );

  const clientErrors = useMemo(() => {
    return {
      nombre: validarNombreCampo(form.nombre, 'El nombre', true),
      segundoNombre: validarNombreCampo(form.segundoNombre, 'El segundo nombre', false),
      apellidoPaterno: validarNombreCampo(form.apellidoPaterno, 'El apellido paterno', true),
      apellidoMaterno: validarNombreCampo(form.apellidoMaterno, 'El apellido materno', true),
      fechaNacimiento: validarMayoriaEdad(form.fechaNacimiento),
      curp: validarCurp(form.curp, true),
      rfc: validarRfc(form.rfc, true),
      correo: validarCorreo(form.correo, true),
      telefonoMovil: validarTelefono(form.telefonoMovil, true, 'El teléfono móvil'),
      telefonoAlterno: validarTelefono(form.telefonoAlterno, false, 'El teléfono alterno'),
      ocupacionId: form.ocupacionId ? '' : 'Selecciona una ocupación.',
      puestoId: form.puestoId ? '' : 'Selecciona un puesto.',
      rangoSalarialId: form.rangoSalarialId ? '' : 'Selecciona un rango salarial.',
      empresa: validarTextoLibre(form.empresa, 'La empresa', 100, false),
      cp: validarCp(form.cp),
      colonia: form.colonia ? '' : 'Selecciona una colonia válida del CP.',
      calle: validarTextoLibre(form.calle, 'La calle', 100, true),
      numeroExterior: validarTextoLibre(form.numeroExterior, 'El número exterior', 20, true),
      numeroInterior: validarTextoLibre(form.numeroInterior, 'El número interior', 20, false),
    };
  }, [form]);

  const formularioValido = useMemo(() => {
    const sinErroresCampos = Object.values(clientErrors).every((msg) => !msg);
    return sinErroresCampos && pwdEval.allValid;
  }, [clientErrors, pwdEval.allValid]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!formularioValido) return;
    setGlobalError('');
    setServerFieldErrors({});
    setSubmitting(true);

    const payload = {
      nombre: form.nombre,
      segundoNombre: form.segundoNombre.trim() ? form.segundoNombre : null,
      apellidoPaterno: form.apellidoPaterno,
      apellidoMaterno: form.apellidoMaterno,
      curp: form.curp.trim().toUpperCase(),
      rfc: form.rfc.trim().toUpperCase(),
      fechaNacimiento: form.fechaNacimiento,
      sexo: form.sexo,
      nacionalidad: form.nacionalidad,
      estadoCivil: form.estadoCivil,
      correo: form.correo.trim().toLowerCase(),
      telefonoMovil: form.telefonoMovil.trim(),
      telefonoAlterno: form.telefonoAlterno.trim() ? form.telefonoAlterno.trim() : null,
      ocupacionId: Number(form.ocupacionId),
      puestoId: Number(form.puestoId),
      rangoSalarialId: Number(form.rangoSalarialId),
      empresa: form.empresa.trim() ? form.empresa.trim() : null,
      cp: form.cp.trim(),
      colonia: form.colonia,
      municipio: form.municipio || null,
      estado: form.estado || null,
      pais: 'MEXICO',
      calle: form.calle.trim(),
      numeroExterior: form.numeroExterior.trim(),
      numeroInterior: form.numeroInterior.trim() ? form.numeroInterior.trim() : null,
      password: form.password,
    };

    try {
      const { data } = await authApi.post('/clientes', payload);
      const info = data?.datos || data;
      if (onSuccess) {
        onSuccess(info);
        setForm((prev) => ({
          ...INITIAL_FORM,
          ocupacionId: prev.ocupacionId,
          puestoId: prev.puestoId,
          rangoSalarialId: prev.rangoSalarialId,
        }));
      } else {
        navigate('/login', {
          state: {
            correo: payload.correo,
            registeredMsg: `Cuenta creada exitosamente (No. Cuenta: ${info?.numeroCuenta || 'asignada'}). Ahora inicia sesión.`,
          },
        });
      }
    } catch (err) {
      const fieldMap = extraerErroresCampos(err);
      if (fieldMap) {
        setServerFieldErrors(fieldMap);
      }
      setGlobalError(extraerMensajeError(err, 'No fue posible completar el registro.'));
    } finally {
      setSubmitting(false);
    }
  }

  function renderFeedback(campo, valorActual) {
    const err = serverFieldErrors[campo] || clientErrors[campo];
    if (!valorActual && !serverFieldErrors[campo]) return null;
    if (err) {
      return (
        <div className="field-feedback field-feedback-error">
          <span>✗</span>
          <span>{err}</span>
        </div>
      );
    }
    return (
      <div className="field-feedback field-feedback-valid">
        <span>✓</span>
        <span>Campo válido</span>
      </div>
    );
  }

  const cardContent = (
    <div className={embedded ? 'card' : 'auth-card-wide'}>
      {!embedded && (
        <div style={{ marginBottom: '16px' }}>
          <span className="badge badge-ADMIN" style={{ marginBottom: '6px' }}>
            Nueva cuenta
          </span>
          <h1 style={{ margin: '0 0 4px', fontSize: '1.4rem' }}>Registro de Nuevo Cliente</h1>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.86rem' }}>
            Completa tu información personal y domicilio para abrir tu cuenta.
          </p>
        </div>
      )}

      {globalError && <div className="alert alert-error">{globalError}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <h2 className="section-title">1. Datos personales</h2>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="reg-nombre">
              Primer nombre * ({contarPalabras(form.nombre)}/36 palabras)
            </label>
            <input
              id="reg-nombre"
              type="text"
              className={`form-input ${form.nombre ? (clientErrors.nombre || serverFieldErrors.nombre ? 'input-error' : 'input-valid') : ''}`}
              value={form.nombre}
              onChange={(e) => updateField('nombre', e.target.value)}
              placeholder="Ej. María"
              required
            />
            {renderFeedback('nombre', form.nombre)}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-segundoNombre">
              Segundo nombre (opcional · {contarPalabras(form.segundoNombre)}/36 palabras)
            </label>
            <input
              id="reg-segundoNombre"
              type="text"
              className={`form-input ${form.segundoNombre ? (clientErrors.segundoNombre || serverFieldErrors.segundoNombre ? 'input-error' : 'input-valid') : ''}`}
              value={form.segundoNombre}
              onChange={(e) => updateField('segundoNombre', e.target.value)}
              placeholder="Opcional"
            />
            {renderFeedback('segundoNombre', form.segundoNombre)}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-apellidoPaterno">
              Apellido paterno * ({contarPalabras(form.apellidoPaterno)}/36 palabras)
            </label>
            <input
              id="reg-apellidoPaterno"
              type="text"
              className={`form-input ${form.apellidoPaterno ? (clientErrors.apellidoPaterno || serverFieldErrors.apellidoPaterno ? 'input-error' : 'input-valid') : ''}`}
              value={form.apellidoPaterno}
              onChange={(e) => updateField('apellidoPaterno', e.target.value)}
              placeholder="Ej. González"
              required
            />
            {renderFeedback('apellidoPaterno', form.apellidoPaterno)}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-apellidoMaterno">
              Apellido materno * ({contarPalabras(form.apellidoMaterno)}/36 palabras)
            </label>
            <input
              id="reg-apellidoMaterno"
              type="text"
              className={`form-input ${form.apellidoMaterno ? (clientErrors.apellidoMaterno || serverFieldErrors.apellidoMaterno ? 'input-error' : 'input-valid') : ''}`}
              value={form.apellidoMaterno}
              onChange={(e) => updateField('apellidoMaterno', e.target.value)}
              placeholder="Ej. López"
              required
            />
            {renderFeedback('apellidoMaterno', form.apellidoMaterno)}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-fechaNacimiento">
              Fecha de nacimiento * (Mayor de 18 años)
            </label>
            <input
              id="reg-fechaNacimiento"
              type="date"
              className={`form-input ${form.fechaNacimiento ? (clientErrors.fechaNacimiento ? 'input-error' : 'input-valid') : ''}`}
              value={form.fechaNacimiento}
              onChange={(e) => updateField('fechaNacimiento', e.target.value)}
              required
            />
            {renderFeedback('fechaNacimiento', form.fechaNacimiento)}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-sexo">
              Sexo *
            </label>
            <select
              id="reg-sexo"
              className="form-select"
              value={form.sexo}
              onChange={(e) => updateField('sexo', e.target.value)}
            >
              <option value="HOMBRE">Hombre (H)</option>
              <option value="MUJER">Mujer (M)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-estadoCivil">
              Estado civil *
            </label>
            <select
              id="reg-estadoCivil"
              className="form-select"
              value={form.estadoCivil}
              onChange={(e) => updateField('estadoCivil', e.target.value)}
            >
              <option value="SOLTERO">Soltero(a)</option>
              <option value="CASADO">Casado(a)</option>
              <option value="DIVORCIADO">Divorciado(a)</option>
              <option value="VIUDO">Viudo(a)</option>
              <option value="UNION_LIBRE">Unión libre</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-nacionalidad">
              Nacionalidad *
            </label>
            <select
              id="reg-nacionalidad"
              className="form-select"
              value={form.nacionalidad}
              onChange={(e) => updateField('nacionalidad', e.target.value)}
            >
              <option value="MEXICANA">Mexicana</option>
            </select>
          </div>
        </div>

        <h2 className="section-title">2. Identificación oficial</h2>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="reg-curp">
              CURP (18 caracteres) *
            </label>
            <input
              id="reg-curp"
              type="text"
              maxLength={18}
              className={`form-input mono ${form.curp ? (clientErrors.curp || serverFieldErrors.curp ? 'input-error' : 'input-valid') : ''}`}
              value={form.curp}
              onChange={(e) => updateField('curp', e.target.value.toUpperCase())}
              placeholder="AAAA000000HDFRRR00"
              required
            />
            {renderFeedback('curp', form.curp)}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-rfc">
              RFC (12 o 13 caracteres) *
            </label>
            <input
              id="reg-rfc"
              type="text"
              maxLength={13}
              className={`form-input mono ${form.rfc ? (clientErrors.rfc || serverFieldErrors.rfc ? 'input-error' : 'input-valid') : ''}`}
              value={form.rfc}
              onChange={(e) => updateField('rfc', e.target.value.toUpperCase())}
              placeholder="AAAA000000XXX"
              required
            />
            {renderFeedback('rfc', form.rfc)}
          </div>
        </div>

        <h2 className="section-title">3. Contacto</h2>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="reg-correo">
              Correo electrónico *
            </label>
            <input
              id="reg-correo"
              type="email"
              maxLength={100}
              className={`form-input ${form.correo ? (clientErrors.correo || serverFieldErrors.correo ? 'input-error' : 'input-valid') : ''}`}
              value={form.correo}
              onChange={(e) => updateField('correo', e.target.value)}
              placeholder="correo@ejemplo.com"
              required
            />
            {renderFeedback('correo', form.correo)}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-telefonoMovil">
              Teléfono móvil (10 dígitos) *
            </label>
            <input
              id="reg-telefonoMovil"
              type="tel"
              maxLength={10}
              className={`form-input ${form.telefonoMovil ? (clientErrors.telefonoMovil || serverFieldErrors.telefonoMovil ? 'input-error' : 'input-valid') : ''}`}
              value={form.telefonoMovil}
              onChange={(e) => updateField('telefonoMovil', e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="5512345678"
              required
            />
            {renderFeedback('telefonoMovil', form.telefonoMovil)}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-telefonoAlterno">
              Teléfono alterno (opcional)
            </label>
            <input
              id="reg-telefonoAlterno"
              type="tel"
              maxLength={10}
              className={`form-input ${form.telefonoAlterno ? (clientErrors.telefonoAlterno ? 'input-error' : 'input-valid') : ''}`}
              value={form.telefonoAlterno}
              onChange={(e) => updateField('telefonoAlterno', e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="Opcional 10 dígitos"
            />
            {renderFeedback('telefonoAlterno', form.telefonoAlterno)}
          </div>
        </div>

        <h2 className="section-title">4. Información laboral</h2>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="reg-ocupacion">
              Ocupación *
            </label>
            <select
              id="reg-ocupacion"
              className="form-select"
              value={form.ocupacionId}
              onChange={(e) => updateField('ocupacionId', e.target.value)}
              required
            >
              {ocupaciones.map((o) => (
                <option key={o.id} value={String(o.id)}>
                  {o.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-puesto">
              Puesto *
            </label>
            <select
              id="reg-puesto"
              className="form-select"
              value={form.puestoId}
              onChange={(e) => updateField('puestoId', e.target.value)}
              required
            >
              {puestos.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-rango">
              Rango salarial mensual *
            </label>
            <select
              id="reg-rango"
              className="form-select"
              value={form.rangoSalarialId}
              onChange={(e) => updateField('rangoSalarialId', e.target.value)}
              required
            >
              {rangos.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.etiqueta}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-empresa">
              Empresa (opcional)
            </label>
            <input
              id="reg-empresa"
              type="text"
              maxLength={100}
              className="form-input"
              value={form.empresa}
              onChange={(e) => updateField('empresa', e.target.value)}
              placeholder="Opcional"
            />
            {renderFeedback('empresa', form.empresa)}
          </div>
        </div>

        <h2 className="section-title">5. Domicilio</h2>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="reg-cp">
              Código Postal (5 dígitos) *
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                id="reg-cp"
                type="text"
                maxLength={5}
                className={`form-input mono ${form.cp ? (clientErrors.cp || coloniasPostali.length === 0 ? 'input-error' : 'input-valid') : ''}`}
                value={form.cp}
                onChange={(e) => updateField('cp', e.target.value)}
                placeholder="06700"
                required
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => consultarCp(form.cp)}
                disabled={cpLoading || form.cp.length !== 5}
              >
                {cpLoading ? '...' : 'Buscar CP'}
              </button>
            </div>
            {cpMsg && (
              <div
                className={`field-feedback ${
                  coloniasPostali.length > 0 ? 'field-feedback-valid' : 'field-feedback-error'
                }`}
              >
                <span>{cpMsg}</span>
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-colonia">
              Colonia *
            </label>
            {coloniasPostali.length > 0 ? (
              <select
                id="reg-colonia"
                className="form-select input-valid"
                value={form.colonia}
                onChange={(e) => updateField('colonia', e.target.value)}
                required
              >
                {coloniasPostali.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="reg-colonia"
                type="text"
                className="form-input"
                value={form.colonia}
                placeholder="Ingresa primero un CP válido"
                readOnly
              />
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-municipio">
              Municipio / Alcaldía
            </label>
            <input
              id="reg-municipio"
              type="text"
              className="form-input"
              value={form.municipio}
              readOnly
              placeholder="Autocompletado por CP"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-estado">
              Estado
            </label>
            <input
              id="reg-estado"
              type="text"
              className="form-input"
              value={form.estado}
              readOnly
              placeholder="Autocompletado por CP"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-calle">
              Calle *
            </label>
            <input
              id="reg-calle"
              type="text"
              maxLength={100}
              className={`form-input ${form.calle ? (clientErrors.calle ? 'input-error' : 'input-valid') : ''}`}
              value={form.calle}
              onChange={(e) => updateField('calle', e.target.value)}
              placeholder="Av. Insurgentes Sur"
              required
            />
            {renderFeedback('calle', form.calle)}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-numeroExterior">
              Número exterior *
            </label>
            <input
              id="reg-numeroExterior"
              type="text"
              maxLength={20}
              className={`form-input ${form.numeroExterior ? (clientErrors.numeroExterior ? 'input-error' : 'input-valid') : ''}`}
              value={form.numeroExterior}
              onChange={(e) => updateField('numeroExterior', e.target.value)}
              placeholder="123"
              required
            />
            {renderFeedback('numeroExterior', form.numeroExterior)}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-numeroInterior">
              Número interior (opcional)
            </label>
            <input
              id="reg-numeroInterior"
              type="text"
              maxLength={20}
              className="form-input"
              value={form.numeroInterior}
              onChange={(e) => updateField('numeroInterior', e.target.value)}
              placeholder="Depto 4B"
            />
          </div>
        </div>

        <h2 className="section-title">6. Credenciales de acceso</h2>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">
              Contraseña *
            </label>
            <div className="input-with-icon">
              <input
                id="reg-password"
                type={mostrarPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className="form-input has-right-icon"
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                required
              />
              <button
                type="button"
                className="input-icon-right"
                onClick={() => setMostrarPassword((v) => !v)}
              >
                {mostrarPassword ? '🙈' : '👁'}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-confirmPassword">
              Confirmar contraseña *
            </label>
            <input
              id="reg-confirmPassword"
              type={mostrarPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className="form-input"
              value={form.confirmPassword}
              onChange={(e) => updateField('confirmPassword', e.target.value)}
              required
            />
          </div>
        </div>

        <PasswordChecklist checks={pwdEval.checks} />

        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={submitting || !formularioValido}
        >
          {submitting ? 'Registrando cliente...' : 'Completar registro'}
        </button>
      </form>

      {!embedded && (
        <div style={{ marginTop: '18px', textAlign: 'center', fontSize: '0.88rem' }}>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>
            Inicia sesión aquí
          </Link>
        </div>
      )}
    </div>
  );

  if (embedded) return cardContent;

  return <div className="auth-wrapper">{cardContent}</div>;
}
