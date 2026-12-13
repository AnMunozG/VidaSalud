import api from './api';

// El backend de reportería (ms-vidasalud-report) expone los eventos que llegan
// desde Kafka (`appointments.events`) y sus KPIs. Las series que muestra la UI
// se derivan de esos eventos para no duplicar lógica en el microservicio.

const MS_DIA = 24 * 60 * 60 * 1000;

// Convierte el rango de fechas de la UI (YYYY-MM-DD) en la ventana `days` que
// acepta el backend y en los límites exactos para filtrar en el cliente.
const ventana = (filtros = {}) => {
  const hasta = filtros.hasta ? new Date(`${filtros.hasta}T23:59:59.999`) : new Date();
  const desde = filtros.desde
    ? new Date(`${filtros.desde}T00:00:00`)
    : new Date(hasta.getTime() - 6 * MS_DIA);
  const days = Math.max(1, Math.ceil((hasta.getTime() - desde.getTime()) / MS_DIA) + 1);
  return { days, desdeMs: desde.getTime(), hastaMs: hasta.getTime() };
};

const fechaDeEvento = (evento) => new Date(evento.eventTimestamp ?? evento.createdAt);

const enRango = (evento, desdeMs, hastaMs) => {
  const t = fechaDeEvento(evento).getTime();
  return Number.isFinite(t) && t >= desdeMs && t <= hastaMs;
};

const horaDe = (evento) => {
  const d = fechaDeEvento(evento);
  if (Number.isNaN(d.getTime())) return null;
  return `${String(d.getHours()).padStart(2, '0')}:00`;
};

const diaDe = (evento) => {
  const d = fechaDeEvento(evento);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Una atención emite varios eventos (creación + cambios de estado). Para las
// series se cuenta una sola vez, usando el evento más antiguo de cada atención.
const atencionesUnicas = (eventos) => {
  const porAtencion = new Map();
  eventos.forEach((evento) => {
    if (evento.appointmentId == null) return;
    const clave = String(evento.appointmentId);
    const previo = porAtencion.get(clave);
    if (!previo || String(evento.eventTimestamp) < String(previo.eventTimestamp)) {
      porAtencion.set(clave, evento);
    }
  });
  return [...porAtencion.values()];
};

const agrupar = (lista, clave, campo) => {
  const acc = new Map();
  lista.forEach((evento) => {
    const k = clave(evento);
    if (k == null) return;
    acc.set(k, (acc.get(k) || 0) + 1);
  });
  return [...acc.entries()].map(([name, cantidad]) => ({ name, [campo]: cantidad }));
};

// El productor de atenciones envía `serviceName` como "Prestación <id>".
// El nombre legible se resuelve con el catálogo real y, si falla, se deja igual.
const resolverServicios = (eventos, prestaciones) => {
  const nombres = new Map(
    (Array.isArray(prestaciones) ? prestaciones : []).map((p) => [String(p.id), p.nombre]),
  );
  return eventos.map((evento) => {
    const raw = evento.serviceName || 'Sin prestación';
    const match = /^Prestación\s+(\d+)$/.exec(raw);
    return { ...evento, serviceName: match ? (nombres.get(match[1]) || raw) : raw };
  });
};

export const reportesService = {
  getPanel: async (filtros = {}) => {
    const { days, desdeMs, hastaMs } = ventana(filtros);

    const [eventosRaw, prestaciones] = await Promise.all([
      api.get('/reports/events', { params: { days } }),
      api.get('/catalogo/prestaciones').catch(() => []),
    ]);

    const eventos = resolverServicios(
      (Array.isArray(eventosRaw) ? eventosRaw : []).filter((e) => enRango(e, desdeMs, hastaMs)),
      prestaciones,
    );
    const atenciones = atencionesUnicas(eventos);

    const porHora = agrupar(atenciones, horaDe, 'atenciones')
      .sort((a, b) => a.name.localeCompare(b.name));
    const porDia = agrupar(atenciones, diaDe, 'atenciones')
      .sort((a, b) => a.name.localeCompare(b.name));
    const demanda = agrupar(atenciones, (e) => e.serviceName, 'cantidad')
      .sort((a, b) => b.cantidad - a.cantidad);

    return {
      porHora,
      porDia,
      demanda,
      resumen: {
        atenciones: atenciones.length,
        eventos: eventos.length,
        prestaciones: demanda.filter((d) => d.cantidad > 0).length,
      },
    };
  },
};
