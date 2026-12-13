import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../componentes/AuthContext";
import { Cargando, EstadoContenido } from "../componentes/Estado";
import BadgeEstado from "../componentes/BadgeEstado";
import Modal from "../componentes/Modal";
import ModalFormulario from "../componentes/ModalFormulario";
import BannerPagina from "../componentes/BannerPagina";
import BoTable from "../componentes/BoTable";
import { atencionesService, catalogoService, ESTADOS_ATENCION, formatearFecha, formatearFechaHora, getEstadosDisponibles } from "../api.js";
import { hoySantiagoISO } from "../servicios/disponibilidad.js";
import { BANNERS } from "../componentes/Datos.js";
import { encontrarPorId, descargarBlob } from "../utilidades.js";

const mensajeDeError = (err, porDefecto) => err?.response?.data?.mensaje || porDefecto;

export default function Appointments() {
  const { user } = useAuth();
  const esPaciente = user.rol === "paciente";

  const [citas, setCitas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtros, setFiltros] = useState({ estado: "Todas", centroId: "", fecha: "" });

  const [showCrear, setShowCrear] = useState(false);
  const [ticketCita, setTicketCita] = useState(null);
  const [cambiandoEstado, setCambiandoEstado] = useState(null);
  const [cancelacionCita, setCancelacionCita] = useState(null);
  const [descargandoPdf, setDescargandoPdf] = useState(false);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const params = esPaciente ? { pacienteId: user.id } : { ...filtros };
      const data = await atencionesService.getAll(params);
      setCitas(Array.isArray(data) ? data : []);
    } finally {
      setCargando(false);
    }
  }, [esPaciente, user.id, filtros]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos
    cargar();
  }, [cargar]);

  const cambiarEstado = async (cita, estado) => {
    if (estado === "Cancelada") {
      setCancelacionCita(cita);
      return;
    }
    setCambiandoEstado(cita.id);
    try {
      await atencionesService.changeEstado(cita.id, estado, user);
      await cargar();
    } catch (err) {
      setError(mensajeDeError(err, "No se pudo actualizar el estado."));
    } finally {
      setCambiandoEstado(null);
    }
  };

  const confirmarCancelacion = async () => {
    if (!cancelacionCita) return;
    setCambiandoEstado(cancelacionCita.id);
    try {
      await atencionesService.changeEstado(cancelacionCita.id, "Cancelada", user);
      await cargar();
    } catch (err) {
      setError(mensajeDeError(err, "No se pudo actualizar el estado."));
    } finally {
      setCambiandoEstado(null);
      setCancelacionCita(null);
    }
  };

  // El backend genera el PDF (y publica el evento record); aquí solo se
  // descarga el archivo que devuelve la API.
  const imprimirTicket = async () => {
    if (!ticketCita || descargandoPdf) return;
    setDescargandoPdf(true);
    try {
      const pdf = await atencionesService.solicitarImpresion(ticketCita.id);
      descargarBlob(pdf, `atencion-${ticketCita.codigo || ticketCita.id}.pdf`);
    } catch {
      setError("No se pudo generar el PDF de la atención.");
    } finally {
      setDescargandoPdf(false);
    }
  };

  return (
    <div className="app-page">
      <BannerPagina banner={BANNERS.atenciones} />
      <div className="app-header">
        <h2>
          <i className="bi bi-calendar2-check-fill me-2 c-primary"></i>
          {esPaciente ? "Mis atenciones" : "Atenciones"}
        </h2>
        <div className="d-flex gap-2 align-items-center">
          {!esPaciente && (
            <>
              <label className="form-label m-0 small c-muted">Estado:</label>
              <select
                className="form-select form-select-sm w-auto"
                value={filtros.estado}
                onChange={(e) => setFiltros({ ...filtros, estado: e.target.value })}
              >
                <option value="Todas">Todas</option>
                {ESTADOS_ATENCION.map((e) => <option key={e} value={e}>{e}</option>)}
              </select>
              <label className="form-label m-0 small c-muted">Fecha:</label>
              <input
                type="date"
                className="form-control form-control-sm w-auto"
                value={filtros.fecha}
                onChange={(e) => setFiltros({ ...filtros, fecha: e.target.value })}
              />
            </>
          )}
          <button className="btn btn-sm btn-success" onClick={() => setShowCrear(true)}>
            <i className="bi bi-plus-lg me-1"></i>Agendar
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger small py-2 d-flex justify-content-between">
          <span><i className="bi bi-exclamation-circle-fill me-1"></i>{error}</span>
          <button className="btn-close btn-sm" onClick={() => setError("")} aria-label="Cerrar"></button>
        </div>
      )}

<EstadoContenido
        cargando={cargando}
        textoCargando="Cargando atenciones…"
        vacio={citas.length === 0}
        icono="bi-calendar-x"
        mensaje={esPaciente ? "No tienes atenciones registradas." : "No hay atenciones con los filtros seleccionados."}
        accion={
          <button className="btn btn-outline-primary btn-sm mt-2" onClick={() => setShowCrear(true)}>
            <i className="bi bi-plus-lg me-1"></i>Agendar una atención
          </button>
        }
      >
        <BoTable columnas={["Cod.", "Paciente", "Prestación", "Centro", "Box", "Fecha · Hora", "Estado", { texto: "Acciones", clase: "bo-actions-th" }]}>
          {citas.map((c) => {
              const esPersonal = user.rol !== "paciente";
              const disponibles = getEstadosDisponibles(c.estado, user.rol);
              const estadoTerminal = c.estado === "Cancelada" || c.estado === "Cerrada";
              const puedeImprimir = esPersonal && c.estado !== "Solicitada" && c.estado !== "Cancelada";
              return (
                <tr key={c.id}>
                  <td><span className="bo-id">{c.codigo}</span></td>
                  <td className="fw-medium">{c.pacienteNombre}</td>
                  <td>{c.prestacion}</td>
                  <td>{c.centroNombre}</td>
                  <td>{c.boxCodigo || c.boxNombre}</td>
                  <td>{formatearFechaHora(c.fecha, c.hora)}</td>
                  <td><BadgeEstado estado={c.estado} /></td>
                  <td>
                    <div className="d-flex gap-1 justify-content-end align-items-center">
                      {!estadoTerminal && (
                        <select
                          className="form-select form-select-sm bo-select-sm"
                          value=""
                          disabled={cambiandoEstado === c.id || disponibles.length === 0}
                          onChange={(e) => e.target.value && cambiarEstado(c, e.target.value)}
                          aria-label={`Cambiar estado de ${c.codigo}`}
                        >
                          <option value="">Cambiar</option>
                          {disponibles.map((s) => (
                            <option key={s} value={s}>{s}{(s === "Cancelada" && user.rol === "paciente") ? " (solo con aviso al centro)" : ""}</option>
                          ))}
                        </select>
                      )}
                      {puedeImprimir && (
                        <button
                          className="btn btn-sm btn-outline-secondary py-0 px-1"
                          title="Imprimir ticket de admisión"
                          aria-label={`Imprimir ticket de admisión de ${c.codigo}`}
                          onClick={() => setTicketCita(c)}
                        >
                          <i className="bi bi-printer"></i>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </BoTable>
      </EstadoContenido>

      <CrearAtencionModal
        show={showCrear}
        onClose={() => setShowCrear(false)}
        onCreada={async () => { setShowCrear(false); await cargar(); }}
      />

      {ticketCita && (
        <Modal show onClose={() => setTicketCita(null)} title={`Ticket de admisión — ${ticketCita.codigo}`}>
          <TicketAdmision cita={ticketCita} />
          <div className="d-flex justify-content-end gap-2 mt-3 no-print">
            <button className="btn btn-outline-secondary" onClick={() => setTicketCita(null)}>Cerrar</button>
            <button className="btn btn-primary" onClick={imprimirTicket} disabled={descargandoPdf}>
              <i className={`bi ${descargandoPdf ? "bi-hourglass-split" : "bi-file-earmark-pdf"} me-1`}></i>
              {descargandoPdf ? "Generando PDF..." : "Descargar PDF"}
            </button>
          </div>
        </Modal>
      )}

      <Modal
        show={!!cancelacionCita}
        onClose={() => setCancelacionCita(null)}
        title="Cancelar atención"
        footer={
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setCancelacionCita(null)}>
              No, mantener
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={confirmarCancelacion}
              disabled={cambiandoEstado === cancelacionCita?.id}
            >
              {cambiandoEstado === cancelacionCita?.id ? "Cancelando…" : "Sí, cancelar"}
            </button>
          </>
        }
      >
        <p className="mb-0">
          ¿Cancelar la atención <strong>{cancelacionCita?.codigo}</strong>?
        </p>
      </Modal>
    </div>
  );
}

function CrearAtencionModal({ show, onClose, onCreada }) {
  const { user } = useAuth();
  const esPaciente = user.rol === "paciente";

  const [centros, setCentros] = useState([]);
  const [prestaciones, setPrestaciones] = useState([]);
  const [boxes, setBoxes] = useState([]);
  const [slots, setSlots] = useState([]);
  const [cargandoSlots, setCargandoSlots] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState(() => ({
    centroId: "",
    prestacionId: "",
    codigoBox: "",
    fecha: hoySantiagoISO(),
    hora: "",
    pacienteNombre: esPaciente ? user.nombre : "",
    pacienteEmail: esPaciente ? (user.email || "") : "",
    observaciones: "",
  }));

  useEffect(() => {
    if (!show) return;
    catalogoService.getCentros().then(setCentros);
    catalogoService.getPrestaciones().then(setPrestaciones);
    catalogoService.getBoxes().then(setBoxes);
  }, [show]);

  const centroSeleccionado = encontrarPorId(centros, form.centroId);
  const prestacionSeleccionada = encontrarPorId(prestaciones, form.prestacionId);

  const prestacionesFiltradas = useMemo(() => {
    if (!centroSeleccionado) return prestaciones;
    if (centroSeleccionado.tipo === "dental") return prestaciones.filter((p) => p.categoria === "dental");
    return prestaciones.filter((p) => p.categoria !== "dental");
  }, [prestaciones, centroSeleccionado]);

  const boxesDelCentro = useMemo(
    () => boxes.filter((b) => b.activo !== false && (!form.centroId || Number(b.centroId) === Number(form.centroId))),
    [boxes, form.centroId],
  );

  // Identificador de paciente usado por el backend para detectar choques.
  const pacienteIdSlots = esPaciente
    ? user.id
    : (form.pacienteEmail.trim() ? `pac-${form.pacienteEmail.trim().split("@")[0]}` : undefined);

  // Carga la disponibilidad real cada vez que cambia centro/prestación/box/fecha.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!form.centroId || !form.prestacionId || !form.fecha) {
      setSlots([]);
      return;
    }
    setCargandoSlots(true);
    atencionesService
      .getSlots({
        fecha: form.fecha,
        centroId: form.centroId,
        prestacionId: form.prestacionId,
        codigoBox: form.codigoBox,
        pacienteId: pacienteIdSlots,
      })
      .then((data) => setSlots(Array.isArray(data) ? data : []))
      .catch(() => setSlots([]))
      .finally(() => setCargandoSlots(false));
  }, [form.centroId, form.prestacionId, form.codigoBox, form.fecha, pacienteIdSlots]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const set = (k, v) => {
    const resetHora = k === "centroId" || k === "prestacionId" || k === "codigoBox" || k === "fecha";
    setForm((f) => {
      const siguiente = resetHora ? { ...f, [k]: v, hora: "" } : { ...f, [k]: v };
      // Al cambiar de centro, el box elegido deja de pertenecer a ese centro.
      if (k === "centroId") siguiente.codigoBox = "";
      return siguiente;
    });
  };

  const slotSeleccionado = slots.find((s) => s.hora === form.hora);
  const boxAsignado = form.codigoBox || slotSeleccionado?.box || "";

  const validar = () => {
    if (!form.centroId) return "Selecciona un centro de la red.";
    if (!form.prestacionId) return "Selecciona una prestación.";
    if (!form.fecha) return "Selecciona una fecha.";
    if (!form.hora) return "Selecciona un cupo (hora) disponible.";
    if (!form.pacienteNombre.trim()) return "Ingresa el nombre del paciente.";
    if (!/\S+@\S+\.\S+/.test(form.pacienteEmail.trim())) return "Ingresa un email válido para el paciente.";
    return "";
  };

  const guardar = async (e) => {
    e.preventDefault();
    const err = validar();
    if (err) { setError(err); return; }
    setError("");
    setGuardando(true);
    try {
      await atencionesService.create(
        {
          centroId: Number(form.centroId),
          prestacionId: Number(form.prestacionId),
          fecha: form.fecha,
          hora: form.hora,
          duracionMin: prestacionSeleccionada?.duracionMin,
          codigoBox: boxAsignado,
          pacienteNombre: form.pacienteNombre.trim(),
          pacienteEmail: form.pacienteEmail.trim(),
          observaciones: form.observaciones,
          pacienteId: esPaciente ? user.id : undefined,
        },
        user
      );
      onCreada();
    } catch (err2) {
      setError(mensajeDeError(err2, "No se pudo agendar la atención. Intenta nuevamente."));
    } finally {
      setGuardando(false);
    }
  };

  const disponibilidad = slots.filter((s) => s.estado === "disponible");

  return (
    <ModalFormulario
      show={show}
      onClose={onClose}
      title={esPaciente ? "Agendar atención" : "Registrar atención"}
      size="modal-lg"
      onSubmit={guardar}
      error={error}
      guardando={guardando}
      textoGuardar={esPaciente ? "Solicitar atención" : "Registrar atención"}
      textoGuardando="Agendando…"
      icono="bi-calendar2-plus"
    >
      <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold small">Centro de la red</label>
            <select className="form-select" value={form.centroId} onChange={(e) => set("centroId", e.target.value)}>
              <option value="">Selecciona un centro…</option>
              {centros.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold small">Prestación</label>
            <select className="form-select" value={form.prestacionId} onChange={(e) => set("prestacionId", e.target.value)}>
              <option value="">Selecciona prestación…</option>
              {prestacionesFiltradas.map((p) => (
                <option key={p.id} value={p.id}>{p.nombre} ({p.duracionMin} min)</option>
              ))}
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold small">Fecha</label>
            <input type="date" className="form-control" min={hoySantiagoISO()} value={form.fecha} onChange={(e) => set("fecha", e.target.value)} />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold small">Box</label>
            <select
              className="form-select"
              value={form.codigoBox}
              onChange={(e) => set("codigoBox", e.target.value)}
              disabled={!form.centroId}
            >
              <option value="">Automático (primer box libre)</option>
              {boxesDelCentro.map((b) => (
                <option key={b.id} value={b.codigo}>{b.codigo} · {b.nombre}</option>
              ))}
            </select>
            {form.centroId && boxesDelCentro.length === 0 && (
              <div className="form-text text-danger small">El centro no tiene boxes activos configurados.</div>
            )}
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold small">Paciente</label>
            <input
              type="text"
              className="form-control"
              placeholder="Nombre completo"
              value={form.pacienteNombre}
              onChange={(e) => set("pacienteNombre", e.target.value)}
              readOnly={esPaciente}
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold small">Email del paciente</label>
            <input
              type="email"
              className="form-control"
              placeholder="correo@paciente.cl"
              value={form.pacienteEmail}
              onChange={(e) => set("pacienteEmail", e.target.value)}
              readOnly={esPaciente}
            />
            <div className="form-text small">
              {esPaciente ? "Se completa con el correo de tu cuenta de sesión." : "Correo de contacto del paciente."}
            </div>
          </div>
          <div className="col-12">
            <label className="form-label fw-semibold small">Observaciones</label>
            <input type="text" className="form-control" placeholder="Opcional" value={form.observaciones} onChange={(e) => set("observaciones", e.target.value)} />
          </div>

          <div className="col-12">
            <label className="form-label fw-semibold small">Cupo disponible — {prestacionSeleccionada ? `${prestacionSeleccionada.nombre} · ${prestacionSeleccionada.duracionMin} min` : ""}</label>
            {cargandoSlots ? (
              <Cargando texto="Consultando cupos…" />
            ) : slots.length === 0 ? (
              <div className="alert alert-light border small mb-0">
                <i className="bi bi-info-circle me-1"></i>
                Selecciona centro, prestación y fecha para ver los cupos disponibles.
              </div>
            ) : disponibilidad.length === 0 ? (
              <div className="alert alert-warning small mb-0">
                <i className="bi bi-exclamation-triangle-fill me-1"></i>
                No hay cupos disponibles para esta fecha. Elige otra fecha, box o prestación.
              </div>
            ) : (
              <div className="slot-grid">
                {slots.map((s) => (
                  <button
                    type="button"
                    key={s.hora}
                    className={`slot-chip${form.hora === s.hora ? " selected" : ""}`}
                    disabled={s.estado !== "disponible"}
                    onClick={() => set("hora", s.hora)}
                    title={s.estado === "disponible" && s.box ? `Box sugerido: ${s.box}` : undefined}
                  >
                    {s.hora}
                    {s.estado === "disponible" && !form.codigoBox && s.box && <small>{s.box}</small>}
                    {s.estado === "ocupado" && <small>Ocupado</small>}
                    {s.estado === "pasado" && <small>No disponible</small>}
                    {s.estado === "sin_box" && <small>Sin box</small>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {form.hora && (
          <div className="alert mock-alert small mt-3 mb-0">
            <i className="bi bi-info-circle me-1"></i>
            Al registrar, la atención quedará <strong>solicitada</strong> y reservará el box
            <strong> {boxAsignado || "seleccionado"}</strong>.{" "}
            {esPaciente
              ? "Recibirás una notificación cuando sea confirmada."
              : "Puedes confirmarla desde la lista de atenciones."}
          </div>
        )}
    </ModalFormulario>
  );
}


function TicketAdmision({ cita }) {
  return (
    <div className="ticket-print">
      <div className="d-flex justify-content-between align-items-start border-bottom pb-2 mb-3">
        <div>
          <div className="fw-bold fs-5 c-heading">VidaSalud</div>
          <div className="small text-muted">Ticket de admisión</div>
        </div>
        <div className="text-end">
          <div className="fw-bold">{cita.codigo}</div>
          <div className="small text-muted">{formatearFecha(cita.fecha)} · {cita.hora}</div>
        </div>
      </div>
      <div className="row g-2 small">
        <div className="col-6"><div className="text-muted">Paciente</div><div className="fw-semibold">{cita.pacienteNombre}</div></div>
        <div className="col-6"><div className="text-muted">Prestación</div><div className="fw-semibold">{cita.prestacion}</div></div>
        <div className="col-6"><div className="text-muted">Centro</div><div className="fw-semibold">{cita.centroNombre}</div></div>
        <div className="col-6"><div className="text-muted">Box</div><div className="fw-semibold">{cita.boxNombre}</div></div>
        <div className="col-6"><div className="text-muted">Profesional</div><div className="fw-semibold">{cita.prestadorNombre}</div></div>
        <div className="col-6"><div className="text-muted">Duración estimada</div><div className="fw-semibold">{cita.duracionMin} min</div></div>
      </div>
      <div className="mt-3 small text-muted" style={{ borderTop: "1px dashed var(--border)", paddingTop: "0.6rem" }}>
        Preséntese 10 minutos antes de la hora indicada en caja/admisión de {cita.centroNombre}.
      </div>
    </div>
  );
}