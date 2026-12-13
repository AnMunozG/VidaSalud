import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../componentes/AuthContext";
import { Cargando, EstadoVacio, EstadoContenido } from "../componentes/Estado";
import ModalFormulario from "../componentes/ModalFormulario";
import FechaHoy from "../componentes/FechaHoy";
import BadgeBloqueado from "../componentes/BadgeBloqueado";
import BannerPagina from "../componentes/BannerPagina";
import BoTable from "../componentes/BoTable";
import CampoFiltro from "../componentes/CampoFiltro";
import { catalogoService, atencionesService } from "../api.js";
import { CATEGORIAS, TABS, BANNERS } from "../componentes/Datos.js";
import { hoySantiagoISO } from "../servicios/disponibilidad.js";
import { encontrarPorId } from "../utilidades.js";

export default function Catalog() {
  const { user } = useAuth();
  const esAdmin = user.rol === "admin";

  const [tab, setTab] = useState("prestaciones");

  return (
    <div className="app-page">
      <BannerPagina banner={BANNERS.catalogo} />
      <div className="app-header">
        <h2><i className="bi bi-box-seam-fill me-2 c-primary"></i>Catálogo de prestaciones</h2>
        <FechaHoy />
      </div>

      <div className="d-flex gap-2 mb-4">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`btn btn-sm ${tab === t.id ? "btn-primary" : "btn-outline-secondary"}`}
            onClick={() => setTab(t.id)}
          >
            <i className={`bi ${t.icon} me-1`}></i>{t.label}
          </button>
        ))}
      </div>

      {tab === "prestaciones" && <PrestacionesTab esAdmin={esAdmin} />}
      {tab === "centros" && <CentrosTab esAdmin={esAdmin} />}
      {tab === "boxes" && <BoxesTab esAdmin={esAdmin} />}
      {tab === "cupos" && <CuposTab />}
    </div>
  );
}

// ── Prestaciones ──────────────────────────────────────────
function PrestacionesTab({ esAdmin }) {
  const { user } = useAuth();
  const [lista, setLista] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ nombre: "", categoria: "medicina", duracionMin: 20, requiereBox: true, activa: true });
  const [error, setError] = useState("");

  const cargar = useCallback(() => catalogoService.getPrestaciones().then(setLista).finally(() => setCargando(false)), []);
  useEffect(() => { cargar(); }, [cargar]);

  const guardar = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.nombre.trim()) { setError("El nombre es obligatorio."); return; }
    if (!Number(form.duracionMin) || Number(form.duracionMin) <= 0) { setError("La duración debe ser mayor a 0."); return; }
    try {
      await catalogoService.createPrestacion({ ...form, duracionMin: Number(form.duracionMin) }, user);
      setShowModal(false);
      cargar();
    } catch {
      setError("No se pudo guardar la prestación.");
    }
  };

  const alternar = async (p) => {
    await catalogoService.updatePrestacion(p.id, { activa: !p.activa });
    cargar();
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="c-muted small">{lista.length} prestaciones en el catálogo</span>
        {esAdmin && (
          <button className="btn btn-sm btn-success" onClick={() => setShowModal(true)}>
            <i className="bi bi-plus-lg me-1"></i>Nueva prestación
          </button>
        )}
      </div>

      <EstadoContenido cargando={cargando} vacio={lista.length === 0} icono="bi-clipboard2-x" mensaje="No hay prestaciones registradas.">
        <BoTable columnas={["ID", "Nombre", "Categoría", "Duración", "Requerimiento", "Estado", ...(esAdmin ? [{ texto: "Acciones", clase: "bo-actions-th" }] : [])]}>
              {lista.map((p) => (
                <tr key={p.id}>
                  <td><span className="bo-id">{p.id}</span></td>
                  <td className="fw-medium">{p.nombre}</td>
                  <td className="text-capitalize">{p.categoria}</td>
                  <td>{p.duracionMin} min</td>
                  <td>{p.requiereBox ? <i className="bi bi-door-open text-primary" title="Requiere box"></i> : <span className="text-muted">—</span>}</td>
                  <td>
                    <BadgeBloqueado activo={p.activa} textoActivo="Activa" textoInactivo="Inactiva" />
                  </td>
                  {esAdmin && (
                    <td>
                      <button className="btn btn-sm btn-outline-secondary py-0 px-1" onClick={() => alternar(p)} title={p.activa ? "Desactivar" : "Activar"} aria-label={p.activa ? `Desactivar ${p.nombre}` : `Activar ${p.nombre}`}>
                        <i className={`bi ${p.activa ? "bi-pause-circle" : "bi-play-circle"}`}></i>
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </BoTable>
      </EstadoContenido>

      <ModalFormulario show={showModal} onClose={() => setShowModal(false)} title="Nueva prestación" onSubmit={guardar} error={error}>
          <div className="mb-3">
            <label className="form-label fw-semibold small">Nombre</label>
            <input type="text" className="form-control" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Control de embarazo" />
          </div>
          <div className="row g-3 mb-3">
            <div className="col-md-6">
              <label className="form-label fw-semibold small">Categoría</label>
              <select className="form-select" value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
                {CATEGORIAS.map((c) => <option key={c} value={c} className="text-capitalize">{c}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label fw-semibold small">Duración (min)</label>
              <input type="number" min="5" step="5" className="form-control" value={form.duracionMin} onChange={(e) => setForm({ ...form, duracionMin: e.target.value })} />
            </div>
          </div>
          <div className="form-check form-switch mb-3">
            <input className="form-check-input" type="checkbox" id="reqBox" checked={form.requiereBox} onChange={(e) => setForm({ ...form, requiereBox: e.target.checked })} />
            <label className="form-check-label small" htmlFor="reqBox">Requiere un box clínico</label>
          </div>
      </ModalFormulario>
    </>
  );
}

// ── Centros ───────────────────────────────────────────────
function CentrosTab({ esAdmin }) {
  const [lista, setLista] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({ nombre: "", tipo: "cesfam", direccion: "", ciudad: "", telefono: "", activa: true });
  const [error, setError] = useState("");

  const cargar = useCallback(
    () => catalogoService.getCentros().then(setLista).finally(() => setCargando(false)),
    [],
  );
  useEffect(() => { cargar(); }, [cargar]);

  const abrirNuevo = () => {
    setEditando(null);
    setForm({ nombre: "", tipo: "cesfam", direccion: "", ciudad: "", telefono: "", activa: true });
    setError("");
    setShowModal(true);
  };

  const abrirEditar = (c) => {
    setEditando(c);
    setForm({
      nombre: c.nombre || "",
      tipo: c.tipo || "cesfam",
      direccion: c.direccion || "",
      ciudad: c.ciudad || "",
      telefono: c.telefono || "",
      activa: c.activa !== false,
    });
    setError("");
    setShowModal(true);
  };

  const guardar = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.nombre.trim()) { setError("El nombre es obligatorio."); return; }
    try {
      if (editando) {
        await catalogoService.updateCentro(editando.id, form);
      } else {
        await catalogoService.createCentro(form);
      }
      setShowModal(false);
      cargar();
    } catch {
      setError("No se pudo guardar el centro.");
    }
  };

  const alternar = async (c) => {
    try {
      await catalogoService.updateCentro(c.id, { ...c, activa: !c.activa });
      cargar();
    } catch {
      setError("No se pudo actualizar el estado del centro.");
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="c-muted small">{lista.length} centros registrados</span>
        {esAdmin && (
          <button className="btn btn-sm btn-success" onClick={abrirNuevo}>
            <i className="bi bi-plus-lg me-1"></i>Nuevo centro
          </button>
        )}
      </div>

      {error && !showModal && <div className="alert alert-danger small py-2">{error}</div>}

      <EstadoContenido cargando={cargando} vacio={lista.length === 0} icono="bi-hospital" mensaje="No hay centros registrados.">
        <BoTable columnas={["ID", "Nombre", "Tipo", "Dirección", "Ciudad", "Teléfono", "Estado", ...(esAdmin ? [{ texto: "Acciones", clase: "bo-actions-th" }] : [])]}>
          {lista.map((c) => (
            <tr key={c.id}>
              <td><span className="bo-id">{c.id}</span></td>
              <td className="fw-medium">{c.nombre}</td>
              <td className="text-capitalize">{c.tipo}</td>
              <td>{c.direccion || "—"}</td>
              <td>{c.ciudad || "—"}</td>
              <td>{c.telefono || "—"}</td>
              <td><BadgeBloqueado activo={c.activa} textoActivo="Activo" textoInactivo="Inactivo" /></td>
              {esAdmin && (
                <td>
                  <div className="d-flex gap-1">
                    <button className="btn btn-sm btn-outline-secondary py-0 px-1" onClick={() => abrirEditar(c)} title="Editar" aria-label={`Editar ${c.nombre}`}>
                      <i className="bi bi-pencil"></i>
                    </button>
                    <button className="btn btn-sm btn-outline-secondary py-0 px-1" onClick={() => alternar(c)} title={c.activa ? "Desactivar" : "Activar"} aria-label={c.activa ? `Desactivar ${c.nombre}` : `Activar ${c.nombre}`}>
                      <i className={`bi ${c.activa ? "bi-pause-circle" : "bi-play-circle"}`}></i>
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </BoTable>
      </EstadoContenido>

      <ModalFormulario show={showModal} onClose={() => setShowModal(false)} title={editando ? "Editar centro" : "Nuevo centro"} onSubmit={guardar} error={error}>
        <div className="mb-3">
          <label className="form-label fw-semibold small">Nombre</label>
          <input type="text" className="form-control" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: CESFAM Norte" />
        </div>
        <div className="row g-3 mb-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold small">Tipo</label>
            <select className="form-select" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
              <option value="cesfam">CESFAM</option>
              <option value="sapu">SAPU</option>
              <option value="dental">Dental</option>
              <option value="otro">Otro</option>
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold small">Ciudad</label>
            <input type="text" className="form-control" value={form.ciudad} onChange={(e) => setForm({ ...form, ciudad: e.target.value })} placeholder="Ej: Santiago" />
          </div>
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold small">Dirección</label>
          <input type="text" className="form-control" value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} placeholder="Ej: Av. Principal 123" />
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold small">Teléfono</label>
          <input type="text" className="form-control" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} placeholder="Ej: +56 2 1234 5678" />
        </div>
        <div className="form-check form-switch mb-2">
          <input className="form-check-input" type="checkbox" id="centroActivo" checked={form.activa} onChange={(e) => setForm({ ...form, activa: e.target.checked })} />
          <label className="form-check-label small" htmlFor="centroActivo">Centro activo</label>
        </div>
      </ModalFormulario>
    </>
  );
}

// ── Boxes ─────────────────────────────────────────────────
function BoxesTab({ esAdmin }) {
  const { user } = useAuth();
  const [centros, setCentros] = useState([]);
  const [lista, setLista] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ centroId: "", nombre: "", tipo: "atencion" });
  const [error, setError] = useState("");

  const cargar = useCallback(() => {
    setCargando(true);
    Promise.all([catalogoService.getCentros(), catalogoService.getBoxes()])
      .then(([ces, bx]) => { setCentros(ces); setLista(bx); })
      .finally(() => setCargando(false));
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos
  useEffect(() => { cargar(); }, [cargar]);

  const nombreCentro = (id) => encontrarPorId(centros, id)?.nombre || `Centro ${id}`;

  const guardar = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.centroId) { setError("Selecciona el centro."); return; }
    if (!form.nombre.trim()) { setError("El nombre es obligatorio."); return; }
    try {
      await catalogoService.createBox({ ...form, centroId: Number(form.centroId) }, user);
      setShowModal(false);
      cargar();
    } catch {
      setError("No se pudo guardar el box.");
    }
  };

  const alternar = async (b) => {
    await catalogoService.updateBox(b.id, { activo: !b.activo });
    cargar();
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="c-muted small">{lista.length} boxes operativos</span>
        {esAdmin && (
          <button className="btn btn-sm btn-success" onClick={() => setShowModal(true)}>
            <i className="bi bi-plus-lg me-1"></i>Nuevo box
          </button>
        )}
      </div>

      <EstadoContenido cargando={cargando}>
        <BoTable columnas={["Código", "Nombre", "Centro", "Tipo", "Estado", ...(esAdmin ? [{ texto: "Acciones", clase: "bo-actions-th" }] : [])]}>
              {lista.map((b) => (
                <tr key={b.id}>
                  <td><span className="bo-id">{b.codigo}</span></td>
                  <td className="fw-medium">{b.nombre}</td>
                  <td>{nombreCentro(b.centroId)}</td>
                  <td className="text-capitalize">{b.tipo}</td>
                  <td>
                    <BadgeBloqueado activo={b.activo} />
                  </td>
                  {esAdmin && (
                    <td>
                      <button className="btn btn-sm btn-outline-secondary py-0 px-1" onClick={() => alternar(b)} title={b.activo ? "Desactivar" : "Activar"} aria-label={b.activo ? `Desactivar ${b.nombre}` : `Activar ${b.nombre}`}>
                        <i className={`bi ${b.activo ? "bi-pause-circle" : "bi-play-circle"}`}></i>
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </BoTable>
      </EstadoContenido>

      <ModalFormulario show={showModal} onClose={() => setShowModal(false)} title="Nuevo box clínico" onSubmit={guardar} error={error}>
          <div className="mb-3">
            <label className="form-label fw-semibold small">Centro</label>
            <select className="form-select" value={form.centroId} onChange={(e) => setForm({ ...form, centroId: e.target.value })}>
              <option value="">Selecciona…</option>
              {centros.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </div>
          <div className="mb-3">
            <label className="form-label fw-semibold small">Nombre</label>
            <input type="text" className="form-control" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Box 5, Box Dental 2" />
          </div>
          <div className="mb-3">
            <label className="form-label fw-semibold small">Tipo</label>
            <select className="form-select" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
              <option value="atencion">Atención</option>
              <option value="dental">Dental</option>
              <option value="procedimiento">Procedimiento</option>
            </select>
          </div>
      </ModalFormulario>
    </>
  );
}

// ── Cupos ─────────────────────────────────────────────────
function CuposTab() {
  const [centros, setCentros] = useState([]);
  const [prestaciones, setPrestaciones] = useState([]);
  const [boxes, setBoxes] = useState([]);
  const [form, setForm] = useState({ centroId: "", prestacionId: "", fecha: hoySantiagoISO(), codigoBox: "" });
  const [slots, setSlots] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([catalogoService.getCentros(), catalogoService.getPrestaciones(), catalogoService.getBoxes()])
      .then(([ces, pres, bxs]) => {
        setCentros(ces);
        setPrestaciones(pres);
        setBoxes(bxs);
      })
      .catch(() => setError("No se pudo cargar el catálogo."));
  }, []);

  const boxesCentro = boxes.filter(
    (b) => b.activo !== false && (!form.centroId || Number(b.centroId) === Number(form.centroId)),
  );
  const prestacionSel = encontrarPorId(prestaciones, form.prestacionId);

  const consultar = async (e) => {
    if (e) e.preventDefault();
    setSlots(null);
    setError("");
    if (!form.centroId) { setError("Selecciona un centro para consultar la disponibilidad."); return; }
    if (!form.prestacionId) { setError("Selecciona una prestación para consultar la disponibilidad."); return; }
    setCargando(true);
    try {
      const data = await atencionesService.getSlots({
        fecha: form.fecha,
        centroId: form.centroId,
        prestacionId: form.prestacionId,
        codigoBox: form.codigoBox,
      });
      setSlots(Array.isArray(data) ? data : []);
    } catch (err) {
      setSlots([]);
      setError(err?.response?.data?.mensaje || "No se pudo consultar la disponibilidad.");
    } finally {
      setCargando(false);
    }
  };

  const disponibles = slots ? slots.filter((s) => s.estado === "disponible").length : 0;
  const ocupados = slots ? slots.filter((s) => s.estado === "ocupado").length : 0;
  const pasados = slots ? slots.filter((s) => s.estado === "pasado").length : 0;
  const sinBox = slots ? slots.filter((s) => s.estado === "sin_box").length : 0;

  return (
    <>
      <form onSubmit={consultar} className="bo-filter-bar">
        <CampoFiltro label="Centro">
          <select
            className="form-select form-select-sm w-auto"
            value={form.centroId}
            onChange={(e) => { setForm({ ...form, centroId: e.target.value, codigoBox: "" }); setSlots(null); }}
          >
            <option value="">Selecciona un centro…</option>
            {centros.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </CampoFiltro>
        <CampoFiltro label="Prestación">
          <select
            className="form-select form-select-sm w-auto"
            value={form.prestacionId}
            onChange={(e) => { setForm({ ...form, prestacionId: e.target.value }); setSlots(null); }}
          >
            <option value="">Selecciona…</option>
            {prestaciones.filter((p) => p.activa).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </CampoFiltro>
        <CampoFiltro label="Fecha">
          <input
            type="date"
            className="form-control form-control-sm w-auto"
            min={hoySantiagoISO()}
            value={form.fecha}
            onChange={(e) => { setForm({ ...form, fecha: e.target.value }); setSlots(null); }}
          />
        </CampoFiltro>
        <CampoFiltro label="Box">
          <select
            className="form-select form-select-sm w-auto"
            value={form.codigoBox}
            onChange={(e) => { setForm({ ...form, codigoBox: e.target.value }); setSlots(null); }}
            disabled={!form.centroId}
          >
            <option value="">Todos los boxes</option>
            {boxesCentro.map((b) => <option key={b.id} value={b.codigo}>{b.codigo} · {b.nombre}</option>)}
          </select>
        </CampoFiltro>
        <button type="submit" className="btn btn-sm btn-primary">
          <i className="bi bi-search me-1"></i>Consultar disponibilidad
        </button>
      </form>

      {error && <div className="alert alert-danger small py-2"><i className="bi bi-exclamation-circle-fill me-1"></i>{error}</div>}

      {cargando && <Cargando texto="Consultando disponibilidad…" />}

      {slots && !cargando && (
        <div className="row g-3">
          <div className="col-lg-8">
            <div className="bo-chart-card">
              <h5 className="mb-3 c-heading">
                <i className="bi bi-calendar-range-fill me-2 c-primary"></i>
                Disponibilidad {form.fecha} — <span className="text-capitalize">{prestacionSel?.nombre}</span>
              </h5>

              {form.centroId && boxesCentro.length === 0 ? (
                <EstadoVacio icon="bi-door-closed" mensaje="El centro no tiene boxes activos configurados." />
              ) : slots.length === 0 ? (
                <EstadoVacio icon="bi-calendar-x" mensaje="Sin horarios para esta fecha y prestación." />
              ) : (
                <>
                  <div className="slot-grid mb-3">
                    {slots.map((s) => (
                      <div
                        key={s.hora}
                        className="slot-chip"
                        style={s.estado !== "disponible" ? { cursor: "default", opacity: 0.7 } : {}}
                      >
                        {s.hora}
                        <small style={{ color: s.estado === "disponible" ? "var(--accent)" : "var(--danger)" }}>
                          {s.estado === "disponible"
                            ? (s.capacidad > 1 ? `${s.libres}/${s.capacidad} libres` : "Disponible")
                            : s.estado === "pasado" ? "Hora pasada" : s.estado === "sin_box" ? "Sin box" : "Ocupado"}
                        </small>
                      </div>
                    ))}
                  </div>
                  <div className="d-flex flex-wrap gap-2 align-items-center">
                    <span className="badge bg-success">{disponibles} disponibles</span>
                    <span className="badge bg-danger">{ocupados} ocupados</span>
                    {pasados > 0 && <span className="badge bg-secondary">{pasados} horas pasadas</span>}
                    {sinBox > 0 && <span className="badge bg-warning text-dark">{sinBox} sin box</span>}
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="col-lg-4">
            <div className="bo-chart-card h-100">
              <h5 className="mb-3 c-heading"><i className="bi bi-graph-up-arrow me-2 c-primary"></i>Resumen</h5>
              <div className="d-grid gap-2">
                <div className="d-flex justify-content-between"><span className="c-muted">Horarios del día</span><strong>{slots.length}</strong></div>
                <div className="d-flex justify-content-between"><span className="c-muted">Con cupo</span><strong className="text-success">{disponibles}</strong></div>
                <div className="d-flex justify-content-between"><span className="c-muted">Ocupados</span><strong className="text-danger">{ocupados}</strong></div>
                <div className="d-flex justify-content-between"><span className="c-muted">Duración</span><strong>{prestacionSel?.duracionMin || 20} min</strong></div>
                <div className="d-flex justify-content-between"><span className="c-muted">Boxes considerados</span><strong>{form.codigoBox ? 1 : boxesCentro.length}</strong></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
