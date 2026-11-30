import { useCallback, useEffect, useState } from 'react';
import authApi, { extraerMensajeError } from '../api/authApi';
import { useAuth } from '../hooks/useAuth';
import Registro from './Registro';

export default function Admin() {
  const { user } = useAuth();
  const [tab, setTab] = useState('clientes');

  // Clientes y edición
  const [clientes, setClientes] = useState([]);
  const [filtroCorreo, setFiltroCorreo] = useState('');
  const [loadingClientes, setLoadingClientes] = useState(false);
  const [clienteSel, setClienteSel] = useState(null);
  const [cuentasCliente, setCuentasCliente] = useState([]);
  const [saldosInput, setSaldosInput] = useState({});

  // Catálogos para edición admin
  const [ocupaciones, setOcupaciones] = useState([]);
  const [puestos, setPuestos] = useState([]);
  const [rangos, setRangos] = useState([]);
  const [editForm, setEditForm] = useState(null);

  // Usuarios y roles
  const [usuarios, setUsuarios] = useState([]);
  const [loadingUsuarios, setLoadingUsuarios] = useState(false);

  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const cargarClientes = useCallback(async (correo = '') => {
    setLoadingClientes(true);
    setError('');
    try {
      const payload = correo.trim() ? { correo: correo.trim() } : {};
      const { data } = await authApi.post('/clientes/buscar', payload);
      const contenido = data?.datos?.contenido || [];
      setClientes(contenido);
    } catch (err) {
      setError(extraerMensajeError(err, 'No se pudo cargar la lista de clientes.'));
    } finally {
      setLoadingClientes(false);
    }
  }, []);

  const cargarUsuarios = useCallback(async () => {
    setLoadingUsuarios(true);
    setError('');
    try {
      const { data } = await authApi.post('/usuarios/buscar', {});
      setUsuarios(data?.datos?.contenido || []);
    } catch (err) {
      setError(extraerMensajeError(err, 'No se pudo cargar la lista de usuarios.'));
    } finally {
      setLoadingUsuarios(false);
    }
  }, []);

  useEffect(() => {
    cargarClientes();
    cargarUsuarios();
    Promise.all([
      authApi.get('/catalogos/ocupaciones'),
      authApi.get('/catalogos/puestos'),
      authApi.get('/catalogos/rangos-salariales'),
    ])
      .then(([rO, rP, rR]) => {
        setOcupaciones(rO.data?.datos || []);
        setPuestos(rP.data?.datos || []);
        setRangos(rR.data?.datos || []);
      })
      .catch(() => {});
  }, [cargarClientes, cargarUsuarios]);

  async function seleccionarCliente(id) {
    setMsg('');
    setError('');
    try {
      const [rDetalle, rCuentas] = await Promise.all([
        authApi.post('/clientes/buscar', { id }),
        authApi.post('/cuentas/buscar', { clienteId: id }),
      ]);
      const d = rDetalle.data?.datos;
      const listaC = rCuentas.data?.datos || [];
      setClienteSel(d);
      setCuentasCliente(listaC);
      const mapSaldos = {};
      for (const c of listaC) {
        mapSaldos[c.numeroCuenta] = String(c.saldo ?? '0.00');
      }
      setSaldosInput(mapSaldos);
      setEditForm({
        id: d.id,
        nombre: d.nombre || '',
        segundoNombre: d.segundoNombre || '',
        apellidoPaterno: d.apellidoPaterno || '',
        apellidoMaterno: d.apellidoMaterno || '',
        curp: d.curp || '',
        rfc: d.rfc || '',
        correo: d.correo || '',
        telefonoMovil: d.telefonoMovil || '',
        telefonoAlterno: d.telefonoAlterno || '',
        ocupacionId: d.ocupacionId ? String(d.ocupacionId) : '',
        puestoId: d.puestoId ? String(d.puestoId) : '',
        rangoSalarialId: d.rangoSalarialId ? String(d.rangoSalarialId) : '',
        empresa: d.empresa || '',
      });
    } catch (err) {
      setError(extraerMensajeError(err, 'No se pudo cargar el detalle del cliente.'));
    }
  }

  async function guardarEdicionCliente(e) {
    e.preventDefault();
    if (!editForm) return;
    setMsg('');
    setError('');
    try {
      const payload = {
        id: editForm.id,
        nombre: editForm.nombre,
        segundoNombre: editForm.segundoNombre.trim() || null,
        apellidoPaterno: editForm.apellidoPaterno,
        apellidoMaterno: editForm.apellidoMaterno,
        curp: editForm.curp.trim().toUpperCase(),
        rfc: editForm.rfc.trim().toUpperCase(),
        correo: editForm.correo.trim().toLowerCase(),
        telefonoMovil: editForm.telefonoMovil.trim(),
        telefonoAlterno: editForm.telefonoAlterno.trim() || null,
        ocupacionId: editForm.ocupacionId ? Number(editForm.ocupacionId) : null,
        puestoId: editForm.puestoId ? Number(editForm.puestoId) : null,
        rangoSalarialId: editForm.rangoSalarialId ? Number(editForm.rangoSalarialId) : null,
        empresa: editForm.empresa.trim() || null,
      };
      await authApi.patch('/clientes', payload);
      setMsg(`Datos del cliente #${editForm.id} actualizados correctamente.`);
      await seleccionarCliente(editForm.id);
      cargarClientes(filtroCorreo);
    } catch (err) {
      setError(extraerMensajeError(err, 'No se pudo actualizar el cliente.'));
    }
  }

  async function actualizarSaldoCuenta(numeroCuenta) {
    setMsg('');
    setError('');
    try {
      const nuevoSaldo = Number(saldosInput[numeroCuenta] ?? 0);
      await authApi.patch('/cuentas/saldo', { numeroCuenta, saldo: nuevoSaldo });
      setMsg(`Saldo de la cuenta ${numeroCuenta} actualizado a $${nuevoSaldo.toFixed(2)}.`);
      if (clienteSel) {
        await seleccionarCliente(clienteSel.id);
      }
    } catch (err) {
      setError(extraerMensajeError(err, 'No se pudo actualizar el saldo.'));
    }
  }

  async function crearCuentaAdicional(clienteId) {
    setMsg('');
    setError('');
    try {
      await authApi.post('/cuentas', { clienteId });
      setMsg('Nueva cuenta creada para el cliente.');
      await seleccionarCliente(clienteId);
    } catch (err) {
      setError(extraerMensajeError(err, 'No se pudo crear la cuenta.'));
    }
  }

  async function cambiarRolUsuario(u) {
    const nuevoRol = u.rol === 'ADMIN' ? 'USER' : 'ADMIN';
    setMsg('');
    setError('');
    try {
      await authApi.patch(`/usuarios/${u.id}/rol`, { rol: nuevoRol });
      setMsg(`Rol de ${u.correo} cambiado a ${nuevoRol}.`);
      cargarUsuarios();
    } catch (err) {
      setError(extraerMensajeError(err, 'No se pudo cambiar el rol.'));
    }
  }

  return (
    <div className="container-wide">
      <div className="page-header">
        <div>
          <h1 className="page-title">Panel de Administración</h1>
          <p className="page-subtitle">
            Gestión integral de clientes (incluyendo CURP/RFC y catálogos), asignación de saldos y roles de usuario.
          </p>
        </div>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === 'clientes' ? 'active' : ''}`}
          onClick={() => setTab('clientes')}
        >
          Clientes y Saldos
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'usuarios' ? 'active' : ''}`}
          onClick={() => setTab('usuarios')}
        >
          Usuarios y Roles
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'alta' ? 'active' : ''}`}
          onClick={() => setTab('alta')}
        >
          + Dar de Alta Cliente
        </button>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {tab === 'clientes' && (
        <div style={{ display: 'grid', gridTemplateColumns: clienteSel ? '1fr 1fr' : '1fr', gap: '20px' }}>
          <div className="card table-wrapper">
            <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Filtrar por correo..."
                value={filtroCorreo}
                onChange={(e) => setFiltroCorreo(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => cargarClientes(filtroCorreo)}
                disabled={loadingClientes}
              >
                Buscar
              </button>
            </div>

            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre / Correo</th>
                  <th>CURP / RFC</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map((c) => (
                  <tr key={c.id}>
                    <td className="mono">#{c.id}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{c.nombreCompleto}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{c.correo}</div>
                    </td>
                    <td className="mono">
                      <div>{c.curp}</div>
                      <div style={{ color: 'var(--text-muted)' }}>{c.rfc}</div>
                    </td>
                    <td>
                      <span className={`badge ${c.activo ? 'badge-ACTIVA' : 'badge-INACTIVA'}`}>
                        {c.activo ? 'ACTIVO' : 'BAJA'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => seleccionarCliente(c.id)}
                      >
                        Editar / Saldo
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {clienteSel && editForm && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                  Cliente #{clienteSel.id} · {clienteSel.nombre}
                </h2>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setClienteSel(null)}
                >
                  Cerrar
                </button>
              </div>

              <h3 className="section-title">Cuentas y asignación de saldo</h3>
              {cuentasCliente.map((cta) => (
                <div
                  key={cta.numeroCuenta}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '10px 0',
                    borderBottom: '1px solid var(--border)',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div className="mono" style={{ fontWeight: 700 }}>
                      Cuenta {cta.numeroCuenta} (#{cta.id})
                    </div>
                    <span className={`badge badge-${cta.estatus}`}>{cta.estatus}</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="form-input"
                      style={{ width: '130px' }}
                      value={saldosInput[cta.numeroCuenta] ?? ''}
                      onChange={(e) =>
                        setSaldosInput((prev) => ({
                          ...prev,
                          [cta.numeroCuenta]: e.target.value,
                        }))
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => actualizarSaldoCuenta(cta.numeroCuenta)}
                    >
                      Asignar saldo
                    </button>
                  </div>
                </div>
              ))}
              <div style={{ marginTop: '10px' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => crearCuentaAdicional(clienteSel.id)}
                >
                  + Crear nueva cuenta
                </button>
              </div>

              <h3 className="section-title">Editar datos del cliente (incluye CURP / RFC)</h3>
              <form onSubmit={guardarEdicionCliente}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Nombre</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.nombre}
                      onChange={(e) => setEditForm({ ...editForm, nombre: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Segundo nombre</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.segundoNombre}
                      onChange={(e) => setEditForm({ ...editForm, segundoNombre: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Apellido paterno</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.apellidoPaterno}
                      onChange={(e) => setEditForm({ ...editForm, apellidoPaterno: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Apellido materno</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.apellidoMaterno}
                      onChange={(e) => setEditForm({ ...editForm, apellidoMaterno: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">CURP (Editable por Admin)</label>
                    <input
                      type="text"
                      maxLength={18}
                      className="form-input mono"
                      value={editForm.curp}
                      onChange={(e) => setEditForm({ ...editForm, curp: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">RFC (Editable por Admin)</label>
                    <input
                      type="text"
                      maxLength={13}
                      className="form-input mono"
                      value={editForm.rfc}
                      onChange={(e) => setEditForm({ ...editForm, rfc: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Correo</label>
                    <input
                      type="email"
                      className="form-input"
                      value={editForm.correo}
                      onChange={(e) => setEditForm({ ...editForm, correo: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Teléfono móvil</label>
                    <input
                      type="text"
                      maxLength={10}
                      className="form-input"
                      value={editForm.telefonoMovil}
                      onChange={(e) => setEditForm({ ...editForm, telefonoMovil: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ocupación</label>
                    <select
                      className="form-select"
                      value={editForm.ocupacionId}
                      onChange={(e) => setEditForm({ ...editForm, ocupacionId: e.target.value })}
                    >
                      {ocupaciones.map((o) => (
                        <option key={o.id} value={String(o.id)}>
                          {o.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Puesto</label>
                    <select
                      className="form-select"
                      value={editForm.puestoId}
                      onChange={(e) => setEditForm({ ...editForm, puestoId: e.target.value })}
                    >
                      {puestos.map((p) => (
                        <option key={p.id} value={String(p.id)}>
                          {p.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Rango salarial</label>
                    <select
                      className="form-select"
                      value={editForm.rangoSalarialId}
                      onChange={(e) => setEditForm({ ...editForm, rangoSalarialId: e.target.value })}
                    >
                      {rangos.map((r) => (
                        <option key={r.id} value={String(r.id)}>
                          {r.etiqueta}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Empresa (opcional)</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.empresa}
                      onChange={(e) => setEditForm({ ...editForm, empresa: e.target.value })}
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary btn-block">
                  Guardar cambios del cliente
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {tab === 'usuarios' && (
        <div className="card table-wrapper">
          {loadingUsuarios ? (
            <p>Cargando usuarios...</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>ID Usuario</th>
                  <th>ID Cliente</th>
                  <th>Correo</th>
                  <th>Rol Actual</th>
                  <th>Estado</th>
                  <th>Gestión de Rol</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => {
                  const esMiPropioUsuario =
                    u.correo?.toLowerCase() === user?.correo?.toLowerCase();
                  return (
                    <tr key={u.id}>
                      <td className="mono">#{u.id}</td>
                      <td className="mono">#{u.clienteId}</td>
                      <td>
                        <strong>{u.correo}</strong>
                        {esMiPropioUsuario && (
                          <span className="badge badge-neutral" style={{ marginLeft: '8px' }}>
                            Tú
                          </span>
                        )}
                      </td>
                      <td>
                        <span className={`badge badge-${u.rol || 'USER'}`}>{u.rol || 'USER'}</span>
                      </td>
                      <td>
                        <span className={`badge ${u.activo ? 'badge-ACTIVA' : 'badge-INACTIVA'}`}>
                          {u.activo ? 'ACTIVO' : 'INACTIVO'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={esMiPropioUsuario}
                          onClick={() => cambiarRolUsuario(u)}
                        >
                          {u.rol === 'ADMIN' ? 'Cambiar a USER' : 'Promover a ADMIN'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'alta' && (
        <Registro
          embedded
          onSuccess={(info) => {
            setMsg(
              `Cliente #${info?.clienteId} registrado con cuenta ${info?.numeroCuenta}. Puedes asignarle saldo en la pestaña Clientes.`
            );
            cargarClientes();
            cargarUsuarios();
            setTab('clientes');
          }}
        />
      )}
    </div>
  );
}
