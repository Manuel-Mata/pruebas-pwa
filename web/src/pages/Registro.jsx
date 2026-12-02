import { useEffect, useMemo, useRef, useState } from 'react';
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
  validarNumeroExterior,
  validarRfc,
  validarTelefono,
  validarTextoLibre, validarNumeroInterior, sanitizarNombre, sanitizarNumeroDomicilio
} from '../utils/validators';
import {
  IconCheck,
  IconX,
  IconEye,
  IconEyeOff,
  IconClock,
  IconAlertTriangle,
  IconChevronLeft,
  IconChevronRight,
} from '../components/Icons';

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

const PASOS = [
  { id: 'personal', numero: 1, titulo: 'Datos personales' },
  { id: 'identificacion', numero: 2, titulo: 'Identificación Oficial' },
  { id: 'contacto', numero: 3, titulo: 'Contacto' },
  { id: 'laboral', numero: 4, titulo: 'Laboral' },
  { id: 'domicilio', numero: 5, titulo: 'Domicilio' },
  { id: 'acceso', numero: 6, titulo: 'Acceso' },
];

export default function Registro({ embedded = false, onSuccess }) {
  const navigate = useNavigate();

  const [pasoActual, setPasoActual] = useState(0);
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

  // Estado de validación en tiempo real del correo (disponibilidad en BD)
  const [correoCheck, setCorreoCheck] = useState({ status: 'idle', mensaje: '' });
  const correoCheckTimer = useRef(null);
  const correoCheckSeq = useRef(0);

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

  // Validación en tiempo real de disponibilidad de correo (debounce)
  useEffect(() => {
    const correoLimpio = form.correo.trim();
    if (correoCheckTimer.current) clearTimeout(correoCheckTimer.current);

    if (!correoLimpio || validarCorreo(correoLimpio, true)) {
      setCorreoCheck({ status: 'idle', mensaje: '' });
      return undefined;
    }

    setCorreoCheck({ status: 'checking', mensaje: 'Verificando disponibilidad...' });
    const miSecuencia = ++correoCheckSeq.current;

    correoCheckTimer.current = setTimeout(async () => {
      try {
        const { data } = await authApi.get('/clientes/correo-disponible', {
          params: { correo: correoLimpio },
        });
        if (miSecuencia !== correoCheckSeq.current) return;
        const disponible = data?.datos;
        if (disponible) {
          setCorreoCheck({ status: 'available', mensaje: 'Este correo está disponible.' });
        } else {
          setCorreoCheck({ status: 'taken', mensaje: 'Este correo ya está registrado.' });
        }
      } catch {
        if (miSecuencia !== correoCheckSeq.current) return;
        setCorreoCheck({ status: 'error', mensaje: 'No se pudo verificar el correo en este momento.' });
      }
    }, 500);

    return () => {
      if (correoCheckTimer.current) clearTimeout(correoCheckTimer.current);
    };
  }, [form.correo]);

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

  const CAMPOS_NOMBRE = ['nombre', 'segundoNombre', 'apellidoPaterno', 'apellidoMaterno'];

  function updateField(campo, valorCrudo) {
    let valor = valorCrudo;
    if (CAMPOS_NOMBRE.includes(campo)) valor = sanitizarNombre(valorCrudo);
    if (campo === 'numeroExterior' || campo === 'numeroInterior') {
      valor = sanitizarNumeroDomicilio(valorCrudo);
    }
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
      numeroExterior: validarNumeroExterior(form.numeroExterior, true),
      numeroInterior: validarNumeroInterior(form.numeroInterior, false),
    };
  }, [form]);

  // Cada campo se habilita solo cuando el requisito previo está lleno y es válido
  const REQUISITO_PREVIO = {
    segundoNombre: 'nombre',
    apellidoPaterno: 'nombre',
    apellidoMaterno: 'apellidoPaterno',
    fechaNacimiento: 'apellidoMaterno',
    sexo: 'fechaNacimiento',
    estadoCivil: 'sexo',
    nacionalidad: 'estadoCivil',
    rfc: 'curp',
    telefonoMovil: 'correo',
    telefonoAlterno: 'telefonoMovil',
    calle: 'colonia',
    numeroExterior: 'calle',
    numeroInterior: 'numeroExterior',
    confirmPassword: 'password',
  };

  function bloqueado(campo) {
    const req = REQUISITO_PREVIO[campo];
    if (!req) return false;
    if (req === 'password') return !form.password || !evaluarPassword(form.password).allValid;
    if (req === 'sexo' || req === 'estadoCivil') return bloqueado(req);
    if (!form[req]) return true;
    if (req === 'correo' && (correoCheck.status === 'checking' || correoCheck.status === 'taken')) return true;
    return Boolean(clientErrors[req]);
  }

  // Campos que pertenecen a cada paso, para bloquear el avance hasta que estén completos y válidos
  const CAMPOS_POR_PASO = {
    personal: ['nombre', 'segundoNombre', 'apellidoPaterno', 'apellidoMaterno', 'fechaNacimiento'],
    identificacion: ['curp', 'rfc'],
    contacto: ['correo', 'telefonoMovil', 'telefonoAlterno'],
    laboral: ['ocupacionId', 'puestoId', 'rangoSalarialId', 'empresa'],
    domicilio: ['cp', 'colonia', 'calle', 'numeroExterior', 'numeroInterior'],
    acceso: [],
  };

  function pasoValido(idPaso) {
    const campos = CAMPOS_POR_PASO[idPaso] || [];
    const sinErrores = campos.every((c) => !clientErrors[c]);
    if (!sinErrores) return false;

    if (idPaso === 'contacto') {
      // No se puede avanzar mientras se verifica el correo o si ya está registrado
      if (correoCheck.status === 'checking' || correoCheck.status === 'taken') return false;
    }
    if (idPaso === 'acceso') {
      return pwdEval.allValid;
    }
    return true;
  }

  const pasosCompletados = useMemo(() => PASOS.map((p) => pasoValido(p.id)), [clientErrors, correoCheck, pwdEval]);

  const formularioValido = useMemo(() => {
    const sinErroresCampos = Object.values(clientErrors).every((msg) => !msg);
    return sinErroresCampos && pwdEval.allValid && correoCheck.status !== 'taken';
  }, [clientErrors, pwdEval.allValid, correoCheck.status]);

  function irASiguiente() {
    if (!pasoValido(PASOS[pasoActual].id)) return;
    setPasoActual((p) => Math.min(p + 1, PASOS.length - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function irAAnterior() {
    setPasoActual((p) => Math.max(p - 1, 0));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function irAPaso(indice) {
    // Solo permite saltar a un paso ya completado o al inmediato siguiente disponible
    if (indice <= pasoActual) {
      setPasoActual(indice);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    for (let i = pasoActual; i < indice; i += 1) {
      if (!pasoValido(PASOS[i].id)) return;
    }
    setPasoActual(indice);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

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
        setPasoActual(0);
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
        // Si el servidor marca un campo de un paso anterior, regresa a ese paso
        for (let i = 0; i < PASOS.length; i += 1) {
          const campos = CAMPOS_POR_PASO[PASOS[i].id] || [];
          if (campos.some((c) => fieldMap[c])) {
            setPasoActual(i);
            break;
          }
        }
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
          <span><IconX size={13} /></span>
          <span>{err}</span>
        </div>
      );
    }
    return (
      <div className="field-feedback field-feedback-valid">
        <span><IconCheck size={13} /></span>
        <span>Campo válido</span>
      </div>
    );
  }

  function renderStepper() {
    return (
      <div className="reg-stepper">
        {PASOS.map((paso, idx) => {
          const estado =
            idx === pasoActual ? 'activo' : pasosCompletados[idx] && idx < pasoActual ? 'completo' : idx < pasoActual ? 'pendiente' : 'futuro';
          return (
            <div className="reg-step-item" key={paso.id}>
              <button
                type="button"
                className={`reg-step-circle reg-step-${estado}`}
                onClick={() => irAPaso(idx)}
                aria-current={idx === pasoActual}
                title={paso.titulo}
              >
                {estado === 'completo' ? <IconCheck size={14} /> : paso.numero}
              </button>
              <span className={`reg-step-label ${idx === pasoActual ? 'reg-step-label-activo' : ''}`}>
                {paso.titulo}
              </span>
              {idx < PASOS.length - 1 && <span className="reg-step-connector" />}
            </div>
          );
        })}
      </div>
    );
  }

  function renderPasoPersonal() {
    return (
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
            disabled={bloqueado('segundoNombre')}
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
            disabled={bloqueado('apellidoPaterno')}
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
            disabled={bloqueado('apellidoMaterno')}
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
            disabled={bloqueado('fechaNacimiento')}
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
            disabled={bloqueado('sexo')}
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
            disabled={bloqueado('estadoCivil')}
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
            disabled={bloqueado('nacionalidad')}
            className="form-select"
            value={form.nacionalidad}
            onChange={(e) => updateField('nacionalidad', e.target.value)}
          >
            <option value="MEXICANA">Mexicana</option>
          </select>
        </div>
      </div>
    );
  }

  function renderPasoIdentificacion() {
    return (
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
            disabled={bloqueado('rfc')}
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
    );
  }

  function renderPasoContacto() {
    const correoVacioOInvalido = !form.correo || clientErrors.correo;
    return (
      <div className="form-grid">
        <div className="form-group">
          <label className="form-label" htmlFor="reg-correo">
            Correo electrónico *
          </label>
          <input
            id="reg-correo"
            type="email"
            maxLength={100}
            className={`form-input ${
              form.correo
                ? clientErrors.correo || serverFieldErrors.correo || correoCheck.status === 'taken'
                  ? 'input-error'
                  : correoCheck.status === 'available'
                  ? 'input-valid'
                  : ''
                : ''
            }`}
            value={form.correo}
            onChange={(e) => updateField('correo', e.target.value)}
            placeholder="correo@ejemplo.com"
            required
          />
          {correoVacioOInvalido
            ? renderFeedback('correo', form.correo)
            : (() => {
                if (correoCheck.status === 'checking') {
                  return (
                    <div className="field-feedback">
                      <span><IconClock size={13} /></span>
                      <span>{correoCheck.mensaje}</span>
                    </div>
                  );
                }
                if (correoCheck.status === 'taken') {
                  return (
                    <div className="field-feedback field-feedback-error">
                      <span><IconX size={13} /></span>
                      <span>{correoCheck.mensaje}</span>
                    </div>
                  );
                }
                if (correoCheck.status === 'available') {
                  return (
                    <div className="field-feedback field-feedback-valid">
                      <span><IconCheck size={13} /></span>
                      <span>{correoCheck.mensaje}</span>
                    </div>
                  );
                }
                if (correoCheck.status === 'error') {
                  return (
                    <div className="field-feedback">
                      <span><IconAlertTriangle size={13} /></span>
                      <span>{correoCheck.mensaje}</span>
                    </div>
                  );
                }
                return null;
              })()}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="reg-telefonoMovil">
            Teléfono móvil (10 dígitos) *
          </label>
          <input
            id="reg-telefonoMovil"
            disabled={bloqueado('telefonoMovil')}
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
            disabled={bloqueado('telefonoAlterno')}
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
    );
  }

  function renderPasoLaboral() {
    return (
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
    );
  }

  function renderPasoDomicilio() {
    return (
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
            disabled={bloqueado('calle')}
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
            disabled={bloqueado('numeroExterior')}
            type="text"
            maxLength={10}
            className={`form-input ${form.numeroExterior ? (clientErrors.numeroExterior ? 'input-error' : 'input-valid') : ''}`}
            value={form.numeroExterior}
            onChange={(e) => updateField('numeroExterior', e.target.value)}
            placeholder="123, 45-B o S/N (máx. 10)"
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
            disabled={bloqueado('numeroInterior')}
            type="text"
            maxLength={10}
            className="form-input"
            value={form.numeroInterior}
            onChange={(e) => updateField('numeroInterior', e.target.value)}
            placeholder="Depto 4B"
          />
        </div>
      </div>
    );
  }

  function renderPasoAcceso() {
    return (
      <>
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
                {mostrarPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-confirmPassword">
              Confirmar contraseña *
            </label>
            <input
              id="reg-confirmPassword"
              disabled={bloqueado('confirmPassword')}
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
      </>
    );
  }

  const RENDER_PASOS = {
    personal: renderPasoPersonal,
    identificacion: renderPasoIdentificacion,
    contacto: renderPasoContacto,
    laboral: renderPasoLaboral,
    domicilio: renderPasoDomicilio,
    acceso: renderPasoAcceso,
  };

  const pasoInfo = PASOS[pasoActual];
  const esUltimoPaso = pasoActual === PASOS.length - 1;

  const cardContent = (
    <div className={embedded ? 'card' : 'auth-card-wide'}>
      {!embedded && (
        <div style={{ marginBottom: '16px' }}>
          <span className="badge badge-ADMIN" style={{ marginBottom: '6px' }}>
            Nueva cuenta
          </span>
          <h1 style={{ margin: '0 0 4px', fontSize: '1.4rem' }}>Registro de Nuevo Cliente</h1>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.86rem' }}>
            Completa cada paso para abrir tu cuenta. No podrás avanzar hasta validar el paso actual.
          </p>
        </div>
      )}

      {renderStepper()}

      {globalError && <div className="alert alert-error">{globalError}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <h2 className="section-title">
          {pasoInfo.numero}. {pasoInfo.titulo}
        </h2>

        {RENDER_PASOS[pasoInfo.id]()}

        <div className="reg-step-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={irAAnterior}
            disabled={pasoActual === 0 || submitting}
          >
            <IconChevronLeft size={15} /> Anterior
          </button>

          {!esUltimoPaso ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={irASiguiente}
              disabled={!pasoValido(pasoInfo.id)}
            >
              Siguiente <IconChevronRight size={15} />
            </button>
          ) : (
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !formularioValido}
            >
              {submitting ? 'Registrando cliente...' : 'Completar registro'}
            </button>
          )}
        </div>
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
