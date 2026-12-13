import api from './api';
import * as mock from '../componentes/Datos.js';
import { USE_MOCKS } from './api';
import { calcularDisponibilidad, DURACION_DEFAULT, hoySantiagoISO } from './disponibilidad.js';

// `true`: la página Atenciones consume el microservicio real
// (/api/atenciones) y la disponibilidad se calcula con boxes/atenciones reales.
const USA_API_ATENCIONES = import.meta.env.VITE_USE_API_ATENCIONES === 'true';

// Estados en MAYÚSCULA que persiste el backend <=> etiquetas de la UI.
const ESTADO_A_ENUM = {
  Solicitada: 'SOLICITADA',
  Confirmada: 'CONFIRMADA',
  'En espera': 'EN_ESPERA',
  'En atención': 'EN_ATENCION',
  Cerrada: 'CERRADA',
  Cancelada: 'CANCELADA',
};
const ENUM_A_ESTADO = Object.fromEntries(Object.entries(ESTADO_A_ENUM).map(([k, v]) => [v, k]));

// La API no guarda la hora real de llegada; se estima la espera a partir de la
// hora programada para los pacientes que ya están en el centro.
const calcularEsperaMin = (fechaHora, estado) => {
  if (String(estado).toUpperCase() === "CONFIRMADA") return 0;
  const programada = new Date(fechaHora);
  if (Number.isNaN(programada.getTime())) return 0;
  return Math.max(0, Math.round((Date.now() - programada.getTime()) / 60000));
};

// Estados que se muestran en la sala de espera del recepcionista.
const SALA_ESPERA_ESTADOS = new Set(["CONFIRMADA", "EN_ESPERA", "EN_ATENCION"]);

const nombreUsuario = (id) => {
  const u = mock.usuariosDemo.find((x) => String(x.id) === String(id));
  if (!u) return null;
  const centro = mock.centros.find((c) => c.id === u.centroId);
  return { nombre: u.nombre, centroNombre: centro?.nombre || '—' };
};

// Traduce Atencion del backend (pacienteId, prestacionId, fechaHora, estado,
// codigoBox, pacienteNombre, pacienteEmail, observaciones, centroId) a la
// forma que espera la UI. El nombre de la prestación y del centro vienen del
// catálogo real; el del paciente, del backend o de los usuarios demo (si coincide).
const aAtencionUI = (a, prestaciones, centros = new Map(), boxes = new Map()) => {
  const p = prestaciones.get(Number(a.prestacionId));
  const usuario = nombreUsuario(a.pacienteId);
  const centro = centros.get(Number(a.centroId));
  const box = boxes.get(String(a.codigoBox || '').trim().toUpperCase());
  return {
    id: a.id,
    codigo: `VSA-${String(a.id).padStart(4, '0')}`,
    pacienteId: a.pacienteId,
    pacienteNombre: a.pacienteNombre || usuario?.nombre || `Paciente ${a.pacienteId}`,
    pacienteEmail: a.pacienteEmail || '',
    prestacionId: a.prestacionId,
    prestacion: p?.nombre || `Prestación ${a.prestacionId}`,
    categoria: p?.categoria || 'medicina',
    duracionMin: a.duracionMin ?? p?.duracionMin ?? DURACION_DEFAULT,
    centroId: a.centroId ?? null,
    centroNombre: centro?.nombre || usuario?.centroNombre || (a.centroId ? `Centro ${a.centroId}` : '—'),
    boxId: box?.id ?? null,
    boxCodigo: a.codigoBox || box?.codigo || '',
    boxNombre: box?.nombre || a.codigoBox || 'Sin box',
    fecha: String(a.fechaHora).slice(0, 10),
    hora: String(a.fechaHora).slice(11, 16),
    estado: ENUM_A_ESTADO[a.estado] || a.estado,
    prestadorNombre: '—',
    observaciones: a.observaciones || '',
    codigoBox: a.codigoBox,
  };
};

export const atencionesService = {
  getAll: async (filtros = {}) => {
    if (USA_API_ATENCIONES) {
      const params = {};
      if (filtros.estado && filtros.estado !== 'Todas') params.estado = ESTADO_A_ENUM[filtros.estado];
      const [lista, prestaciones, centros, boxes] = await Promise.all([
        api.get('/atenciones', { params }),
        api.get('/catalogo/prestaciones'),
        api.get('/catalogo/centros'),
        api.get('/catalogo/boxes'),
      ]);
      const mapaPrestaciones = new Map(prestaciones.map((p) => [Number(p.id), p]));
      const mapaCentros = new Map((centros || []).map((c) => [Number(c.id), c]));
      const mapaBoxes = new Map((boxes || []).map((b) => [String(b.codigo || '').toUpperCase(), b]));
      return lista
        .filter((a) => !filtros.fecha || String(a.fechaHora).startsWith(filtros.fecha))
        .filter((a) => !filtros.pacienteId || String(a.pacienteId) === String(filtros.pacienteId))
        .map((a) => aAtencionUI(a, mapaPrestaciones, mapaCentros, mapaBoxes));
    }
    if (USE_MOCKS) return mock.mockListAppointments(filtros);
    return api.get('/appointments', { params: filtros });
  },
  create: (data, actor) => {
    if (USA_API_ATENCIONES) {
      const pacienteId = data.pacienteId || `pac-${String(data.pacienteEmail || 'anonimo').split('@')[0]}`;
      // El backend fuerza el estado SOLICITADA para toda atención nueva y
      // valida horario/box/paciente. Aquí solo se envían los datos de agenda.
      return api.post('/atenciones', {
        pacienteId,
        prestacionId: Number(data.prestacionId),
        fechaHora: `${data.fecha}T${data.hora || '09:00'}`,
        duracionMin: Number(data.duracionMin) || DURACION_DEFAULT,
        codigoBox: data.codigoBox || '',
        pacienteNombre: data.pacienteNombre || '',
        pacienteEmail: data.pacienteEmail || '',
        observaciones: data.observaciones || '',
        centroId: data.centroId ?? null,
      });
    }
    if (USE_MOCKS) return mock.mockCreateAppointment(data, actor);
    return api.post('/appointments', data);
  },
  changeEstado: (id, estado, actor) => {
    if (USA_API_ATENCIONES) {
      return api.put(`/atenciones/${id}/estado`, { estado: ESTADO_A_ENUM[estado] || estado });
    }
    if (USE_MOCKS) return mock.mockChangeEstado(id, estado, actor);
    return api.patch(`/appointments/${id}/estado`, { estado });
  },
  // El backend genera el PDF y lo devuelve como binario; se descarga en el navegador.
  solicitarImpresion: (id) => {
    if (USA_API_ATENCIONES) {
      return api.post(`/atenciones/${id}/imprimir`, null, { responseType: 'blob' });
    }
    if (USE_MOCKS) {
      return Promise.resolve(new Blob(['VidaSalud - PDF simulado'], { type: 'application/pdf' }));
    }
    return api.post(`/appointments/${id}/print`, null, { responseType: 'blob' });
  },
  // Sala de espera del recepcionista: cuando las atenciones se persisten en el
  // microservicio real, se calcula desde GET /atenciones en lugar de los mocks.
  salaEspera: async () => {
    if (USA_API_ATENCIONES) {
      const [lista, prestaciones, centros, boxes] = await Promise.all([
        api.get('/atenciones'),
        api.get('/catalogo/prestaciones'),
        api.get('/catalogo/centros'),
        api.get('/catalogo/boxes'),
      ]);
      const mapaPrestaciones = new Map(prestaciones.map((p) => [Number(p.id), p]));
      const mapaCentros = new Map((centros || []).map((c) => [Number(c.id), c]));
      const mapaBoxes = new Map((boxes || []).map((b) => [String(b.codigo || '').toUpperCase(), b]));
      const hoy = hoySantiagoISO();
      return lista
        .filter((a) => SALA_ESPERA_ESTADOS.has(a.estado))
        .filter((a) => String(a.fechaHora).startsWith(hoy))
        .map((a) => ({ ...aAtencionUI(a, mapaPrestaciones, mapaCentros, mapaBoxes), tiempoEsperaMin: calcularEsperaMin(a.fechaHora, a.estado) }))
        .sort((x, y) => (x.estado === "En espera" ? -1 : 1) - (y.estado === "En espera" ? -1 : 1) || String(x.hora).localeCompare(String(y.hora)));
    }
    if (USE_MOCKS) return mock.mockSalaEspera();
    return api.get('/dashboard/sala-espera');
  },
  getSlots: async (params) => {
    if (USA_API_ATENCIONES) {
      // Disponibilidad real: grilla según duración de la prestación, boxes
      // activos del centro y atenciones que ya reservan cupo ese día.
      const [prestaciones, boxes, atenciones] = await Promise.all([
        api.get('/catalogo/prestaciones'),
        api.get('/catalogo/boxes'),
        api.get('/atenciones'),
      ]);
      const prestacion = (prestaciones || []).find((p) => Number(p.id) === Number(params.prestacionId));
      const duracionMin = Number(prestacion?.duracionMin) || DURACION_DEFAULT;
      const boxesCentro = (boxes || []).filter(
        (b) => b.activo !== false && (!params.centroId || Number(b.centroId) === Number(params.centroId)),
      );
      return calcularDisponibilidad({
        fecha: params.fecha,
        duracionMin,
        boxes: boxesCentro,
        atenciones,
        codigoBox: params.codigoBox || '',
        pacienteId: params.pacienteId,
      });
    }
    if (USE_MOCKS) {
      return mock.mockListCupos({
        fecha: params.fecha,
        centroId: params.centroId,
        prestacionId: params.prestacionId,
      });
    }
    return api.get('/appointments/slots', { params });
  },
};