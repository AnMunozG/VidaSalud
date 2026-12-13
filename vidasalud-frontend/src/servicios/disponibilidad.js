// Cálculo compartido de cupos/disponibilidad con datos reales del backend.
// Los horarios se interpretan en la zona horaria de Chile (America/Santiago),
// igual que la validación del microservicio de atenciones.

export const HORA_INICIO = 8;
export const HORA_FIN = 17;
export const DURACION_DEFAULT = 20;

// Estados que reservan el box y el horario del paciente. Una solicitud
// pendiente (SOLICITADA) o una atención cancelada no ocupan cupo.
export const ESTADOS_QUE_OCUPAN = new Set([
  "CONFIRMADA",
  "EN_ESPERA",
  "EN_ATENCION",
  "CERRADA",
]);

export const estadoNormalizado = (estado) => String(estado || "").trim().toUpperCase();

export const ocupaCupo = (atencion) => ESTADOS_QUE_OCUPAN.has(estadoNormalizado(atencion?.estado));

export const horaAMinutos = (hora) => {
  const [h, m] = String(hora || "00:00").slice(0, 5).split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
};

export const minutosAHora = (minutos) => {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

export const fechaDeAtencion = (atencion) => String(atencion?.fechaHora || "").slice(0, 10);

export const horaDeAtencion = (atencion) => String(atencion?.fechaHora || "").slice(11, 16);

export const duracionDeAtencion = (atencion) => {
  const duracion = Number(atencion?.duracionMin);
  return Number.isFinite(duracion) && duracion > 0 ? duracion : DURACION_DEFAULT;
};

// Fecha y minuto actual en Chile, independiente de la zona del navegador.
export function ahoraSantiago() {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const valor = (tipo) => partes.find((p) => p.type === tipo)?.value ?? "00";
  let hora = Number(valor("hour"));
  if (hora === 24) hora = 0;
  return {
    fecha: `${valor("year")}-${valor("month")}-${valor("day")}`,
    minutos: hora * 60 + Number(valor("minute")),
  };
}

export const hoySantiagoISO = () => ahoraSantiago().fecha;

// Grilla de horarios de 08:00 a 17:00 según la duración de la prestación.
export function generarSlots(fecha, duracionMin) {
  const duracion = Number(duracionMin) > 0 ? Number(duracionMin) : DURACION_DEFAULT;
  const slots = [];
  const limite = HORA_FIN * 60 - duracion;
  for (let cursor = HORA_INICIO * 60; cursor <= limite; cursor += duracion) {
    slots.push({
      hora: minutosAHora(cursor),
      inicio: cursor,
      fecha,
      duracionMin: duracion,
    });
  }
  return slots;
}

const mismoBox = (atencion, box) => {
  const codigo = String(atencion?.codigoBox || "").trim().toUpperCase();
  if (!codigo) return false;
  return codigo === String(box?.codigo || "").trim().toUpperCase()
    || codigo === String(box?.id || "").trim().toUpperCase();
};

const seSolapan = (inicioA, duracionA, inicioB, duracionB) =>
  inicioA < inicioB + duracionB && inicioB < inicioA + duracionA;

/**
 * Calcula la disponibilidad real de una fecha.
 *
 * @param {object} opciones
 * @param {string} opciones.fecha           yyyy-mm-dd
 * @param {number} opciones.duracionMin     duración de la prestación
 * @param {Array}  opciones.boxes           boxes del centro (objetos con codigo/id/activo)
 * @param {Array}  opciones.atenciones      atenciones crudas del backend
 * @param {string} [opciones.codigoBox]     si se indica, evalúa solo ese box
 * @param {string} [opciones.pacienteId]    si se indica, bloquea choques del paciente
 */
export function calcularDisponibilidad({
  fecha,
  duracionMin,
  boxes = [],
  atenciones = [],
  codigoBox = "",
  pacienteId,
}) {
  const duracion = Number(duracionMin) > 0 ? Number(duracionMin) : DURACION_DEFAULT;
  const { fecha: hoy, minutos: ahora } = ahoraSantiago();

  const boxesActivos = boxes.filter((b) => b && b.activo !== false);
  const candidatos = codigoBox
    ? boxesActivos.filter((b) => String(b.codigo) === String(codigoBox) || String(b.id) === String(codigoBox))
    : boxesActivos;

  const ocupadas = atenciones
    .filter((a) => ocupaCupo(a) && fechaDeAtencion(a) === fecha)
    .map((a) => ({
      inicio: horaAMinutos(horaDeAtencion(a)),
      duracion: duracionDeAtencion(a),
      codigoBox: a.codigoBox,
      pacienteId: a.pacienteId,
    }));

  const ocupadasPaciente = pacienteId
    ? ocupadas.filter((a) => String(a.pacienteId) === String(pacienteId))
    : [];

  return generarSlots(fecha, duracion).map((slot) => {
    const pasado = fecha < hoy || (fecha === hoy && slot.inicio < ahora);
    if (pasado) {
      return { ...slot, estado: "pasado", box: null, libres: 0, capacidad: candidatos.length };
    }
    if (candidatos.length === 0) {
      return { ...slot, estado: "sin_box", box: null, libres: 0, capacidad: 0 };
    }
    if (ocupadasPaciente.some((a) => seSolapan(slot.inicio, duracion, a.inicio, a.duracion))) {
      return { ...slot, estado: "ocupado", box: null, libres: 0, capacidad: candidatos.length };
    }

    let boxLibre = null;
    let libres = 0;
    candidatos.forEach((box) => {
      const ocupado = ocupadas.some(
        (a) => mismoBox(a, box) && seSolapan(slot.inicio, duracion, a.inicio, a.duracion),
      );
      if (!ocupado) {
        libres += 1;
        if (!boxLibre) boxLibre = box.codigo || String(box.id);
      }
    });

    return {
      ...slot,
      estado: libres > 0 ? "disponible" : "ocupado",
      box: boxLibre,
      libres,
      capacidad: candidatos.length,
    };
  });
}
