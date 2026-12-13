import api from './api';

// El backend de auditoría (ms-vidasalud-audit) persiste los eventos que llegan
// desde Kafka y los expone en GET /api/audit/events con filtros por actor,
// tipo de evento y rango temporal en ISO-8601.

const pad = (n) => String(n).padStart(2, '0');

const fechaHoraLocal = (iso) => {
  if (!iso) return { fecha: '', hora: '' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { fecha: '', hora: '' };
  return {
    fecha: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    hora: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
};

const parsePayload = (json) => {
  if (!json) return {};
  try {
    return JSON.parse(json);
  } catch {
    return {};
  }
};

// El evento que publica ms-vidasalud-atenciones trae el detalle del cambio
// (pacienteId, estadoAnterior, estadoActual, codigoBox...) dentro de `payload`,
// mientras que el resto de campos va en la raíz. Los eventos ya guardados
// antes de este formato pueden venir planos, así que se aceptan ambos.
const detalleEvento = (json) => {
  const envelope = parsePayload(json);
  const anidado = envelope?.payload;
  return anidado && typeof anidado === 'object' ? anidado : envelope;
};

const describir = (eventType, payload) => {
  const paciente = payload?.pacienteId != null ? ` · paciente ${payload.pacienteId}` : '';
  const box = payload?.codigoBox ? ` en ${payload.codigoBox}` : '';
  switch (eventType) {
    case 'ATENCION_CREADA':
      return `Registró la atención (estado ${payload?.estadoActual || 'SOLICITADA'})${box}${paciente}`;
    case 'ATENCION_ESTADO_CAMBIADO':
      return `Cambió el estado de ${payload?.estadoAnterior || '—'} a ${payload?.estadoActual || '—'}${paciente}`;
    case 'ATENCION_ELIMINADA':
      return `Eliminó la atención${paciente}`;
    default:
      return `Evento ${eventType || 'registrado'}${paciente}`;
  }
};

const aEventoUI = (evento) => {
  const { fecha, hora } = fechaHoraLocal(evento.eventTimestamp || evento.createdAt);
  const payload = detalleEvento(evento.payloadJson);
  return {
    id: evento.id ?? evento.eventId,
    fecha,
    hora,
    usuario: evento.actorUser || 'sistema',
    rol: String(evento.actorRole || '').split(',')[0].trim().toLowerCase() || 'sistema',
    tipo: evento.eventType || 'EVENTO',
    entidad: 'Atención',
    entidadId: evento.appointmentId != null
      ? `VSA-${String(evento.appointmentId).padStart(4, '0')}`
      : '—',
    descripcion: describir(evento.eventType, payload),
    origen: evento.origin || '',
    centroId: evento.centerId ?? null,
  };
};

// El backend espera fechas ISO-8601 con zona (Instant). Las fechas del
// formulario son YYYY-MM-DD, por lo que se expanden al inicio/fin del día local.
const aParams = ({ usuario, tipo, desde, hasta } = {}) => {
  const params = {};
  if (usuario) params.actorUser = usuario;
  if (tipo && tipo !== 'Todos') params.eventType = tipo;
  if (desde) params.from = new Date(`${desde}T00:00:00`).toISOString();
  if (hasta) params.to = new Date(`${hasta}T23:59:59.999`).toISOString();
  return params;
};

export const auditoriaService = {
  getAll: (filtros = {}) =>
    api.get('/audit/events', { params: aParams(filtros) }).then((lista) =>
      (Array.isArray(lista) ? lista : []).map(aEventoUI),
    ),
};
