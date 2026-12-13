package com.vidasalud.ms_vidasalud_atenciones.service;

import com.vidasalud.ms_vidasalud_atenciones.dto.NotificacionPayload;
import com.vidasalud.ms_vidasalud_atenciones.exception.ReglaNegocioException;
import com.vidasalud.ms_vidasalud_atenciones.model.Atencion;
import com.vidasalud.ms_vidasalud_atenciones.repository.AtencionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

/**
 * Reglas de negocio del módulo de atenciones.
 *
 * <p>Se eliminó la "Regla de Negocio" que descontaba cupo en ms-vidasalud-catalogo
 * al confirmar una atención: apuntaba a una URL inexistente
 * ({@code /api/catalog/services/{id}/descontar-cupo}) y a {@code localhost:8081},
 * que dentro de Docker apunta al propio contenedor. Hasta que el catálogo exponga
 * ese endpoint, la transición de estado solo persiste el nuevo estado.</p>
 *
 * <p>Eventos de notificación publicados en RabbitMQ para que
 * ms-vidasalud-notify los procese:</p>
 * <ul>
 *   <li>Crear atención -&gt; flujo {@code admission} (ticket de admisión).</li>
 *   <li>Cambiar estado -&gt; flujo {@code email} (email/push al paciente).</li>
 *   <li>Imprimir -&gt; flujo {@code record} (generación del PDF).</li>
 * </ul>
 *
 * <p>El PDF del comprobante lo genera este servicio (ver
 * {@link AtencionPdfService}) y se devuelve en la misma respuesta HTTP; además
 * se publica el evento {@code record} en RabbitMQ para el flujo de
 * notificaciones.</p>
 *
 * <p>Además, cada hecho de la atención (creada, cambio de estado, eliminada) se
 * publica en Kafka ({@code appointments.events}) vía {@link AppointmentEventPublisher},
 * para auditoría y reportería.</p>
 *
 * <p>El envío a RabbitMQ y a Kafka es best-effort: si el broker no está disponible,
 * la operación de negocio no falla.</p>
 */
@Service
@RequiredArgsConstructor
public class AtencionService {

    private static final String EVENTO_CREADA = "ATENCION_CREADA";
    private static final String EVENTO_ESTADO = "ATENCION_ESTADO_CAMBIADO";
    private static final String EVENTO_IMPRESA = "ATENCION_IMPRESA";
    private static final String EVENTO_ELIMINADA = "ATENCION_ELIMINADA";

    /** Zona horaria usada para decidir si un horario ya pasó. */
    private static final ZoneId ZONA_HORARIA = ZoneId.of("America/Santiago");

    /** Estados que reservan el box y el horario del paciente. */
    private static final Set<String> ESTADOS_BLOQUEANTES =
            Set.of("CONFIRMADA", "EN_ESPERA", "EN_ATENCION", "CERRADA");

    private static final Set<String> ESTADOS_VALIDOS =
            Set.of("SOLICITADA", "CONFIRMADA", "EN_ESPERA", "EN_ATENCION", "CERRADA", "CANCELADA");

    /** Duración usada cuando la prestación/atención no informa una. */
    private static final int DURACION_DEFAULT_MIN = 20;

    private enum FlujoNotificacion {
        ADMISSION, EMAIL, RECORD
    }

    private final AtencionRepository repository;
    private final NotificationPublisher notificationPublisher;
    private final AppointmentEventPublisher eventPublisher;
    private final AtencionPdfService pdfService;

    public List<Atencion> obtenerTodas() {
        return repository.findAll();
    }

    public Optional<Atencion> obtenerPorId(Long id) {
        return repository.findById(id);
    }

    public List<Atencion> obtenerPorEstado(String estado) {
        return repository.findByEstado(estado);
    }

    public Atencion crear(Atencion atencion) {
        validarDatosMinimos(atencion);
        // Toda atención nueva nace como solicitud, incluso si la crea el personal.
        atencion.setEstado("SOLICITADA");
        atencion.setCodigoBox(normalizarBox(atencion.getCodigoBox()));
        if (atencion.getDuracionMin() == null || atencion.getDuracionMin() <= 0) {
            atencion.setDuracionMin(DURACION_DEFAULT_MIN);
        }
        validarHorarioFuturo(atencion.getFechaHora());
        validarConflictos(atencion, null);
        Atencion guardada = repository.save(atencion);
        notificar(EVENTO_CREADA, guardada, FlujoNotificacion.ADMISSION);
        eventPublisher.publicar(EVENTO_CREADA, guardada, null);
        return guardada;
    }

    public Optional<Atencion> cambiarEstado(Long id, String nuevoEstado) {
        if (nuevoEstado == null || nuevoEstado.isBlank()) {
            throw new ReglaNegocioException(HttpStatus.BAD_REQUEST, "estado_invalido",
                    "Debes indicar el nuevo estado de la atención.");
        }
        String estadoNormalizado = nuevoEstado.trim().toUpperCase(Locale.ROOT);
        if (!ESTADOS_VALIDOS.contains(estadoNormalizado)) {
            throw new ReglaNegocioException(HttpStatus.BAD_REQUEST, "estado_invalido",
                    "Estado desconocido: " + nuevoEstado + ".");
        }
        return repository.findById(id).map(atencion -> {
            // Al pasar de un estado que no reserva cupo a uno que sí (p. ej.
            // SOLICITADA -> CONFIRMADA) se vuelve a validar el horario para que
            // dos atenciones no queden confirmadas en el mismo box/paciente a la
            // misma hora. Si ya estaba reservando cupo no se revalida, para no
            // bloquear el avance de atenciones antiguas que se solapen.
            String estadoAnterior = atencion.getEstado();
            if (ESTADOS_BLOQUEANTES.contains(estadoNormalizado)
                    && !ESTADOS_BLOQUEANTES.contains(normalizarEstado(estadoAnterior))) {
                validarConflictos(atencion, atencion.getId());
            }
            atencion.setEstado(estadoNormalizado);
            Atencion guardada = repository.save(atencion);
            notificar(EVENTO_ESTADO, guardada, FlujoNotificacion.EMAIL);
            eventPublisher.publicar(EVENTO_ESTADO, guardada, estadoAnterior);
            return guardada;
        });
    }

    /**
     * Genera el comprobante PDF de la atención y publica el evento
     * {@code ATENCION_IMPRESA} en el flujo {@code record}.
     *
     * <p>La generación es síncrona para poder devolver el archivo en la misma
     * respuesta HTTP; el evento permite que ms-vidasalud-notify registre/envíe
     * la notificación asociada.</p>
     */
    public Optional<byte[]> generarPdf(Long id) {
        return repository.findById(id).map(atencion -> {
            byte[] pdf = pdfService.generar(atencion);
            notificar(EVENTO_IMPRESA, atencion, FlujoNotificacion.RECORD);
            return pdf;
        });
    }

    public boolean eliminar(Long id) {
        Optional<Atencion> existente = repository.findById(id);
        if (existente.isEmpty()) {
            return false;
        }
        repository.deleteById(id);
        eventPublisher.publicar(EVENTO_ELIMINADA, existente.get(), existente.get().getEstado());
        return true;
    }

    // ── Reglas de agenda ─────────────────────────────────────

    private void validarDatosMinimos(Atencion atencion) {
        if (atencion.getPacienteId() == null || atencion.getPacienteId().isBlank()) {
            throw new ReglaNegocioException(HttpStatus.BAD_REQUEST, "solicitud_invalida",
                    "El paciente es obligatorio para agendar una atención.");
        }
        if (atencion.getPrestacionId() == null) {
            throw new ReglaNegocioException(HttpStatus.BAD_REQUEST, "solicitud_invalida",
                    "La prestación es obligatoria para agendar una atención.");
        }
        if (atencion.getFechaHora() == null) {
            throw new ReglaNegocioException(HttpStatus.BAD_REQUEST, "solicitud_invalida",
                    "Debes indicar la fecha y hora de la atención.");
        }
    }

    /** No se permite agendar en un horario que ya pasó (hora de Chile). */
    private void validarHorarioFuturo(LocalDateTime fechaHora) {
        LocalDateTime ahora = LocalDateTime.now(ZONA_HORARIA).withSecond(0).withNano(0);
        if (fechaHora.isBefore(ahora)) {
            throw new ReglaNegocioException(HttpStatus.BAD_REQUEST, "horario_pasado",
                    "No se puede agendar una atención en un horario que ya pasó.");
        }
    }

    /**
     * Bloquea el horario si otra atención que reserva cupo se solapa en el mismo
     * box o con el mismo paciente. La comparación usa la duración de cada
     * atención, no solo la hora de inicio.
     */
    private void validarConflictos(Atencion candidata, Long idExcluir) {
        LocalDateTime inicio = candidata.getFechaHora();
        LocalDate dia = inicio.toLocalDate();
        List<Atencion> delDia = repository.findByFechaHoraBetween(
                dia.atStartOfDay(),
                dia.plusDays(1).atStartOfDay().minusNanos(1));

        int duracionCandidata = duracion(candidata);
        String boxCandidato = normalizarBox(candidata.getCodigoBox());
        String pacienteCandidato = candidata.getPacienteId();

        for (Atencion existente : delDia) {
            if (idExcluir != null && idExcluir.equals(existente.getId())) {
                continue;
            }
            if (!ESTADOS_BLOQUEANTES.contains(normalizarEstado(existente.getEstado()))) {
                continue;
            }
            String boxExistente = normalizarBox(existente.getCodigoBox());
            boolean mismoBox = boxCandidato != null && boxCandidato.equalsIgnoreCase(boxExistente);
            boolean mismoPaciente = pacienteCandidato != null
                    && pacienteCandidato.equalsIgnoreCase(existente.getPacienteId());
            if (!mismoBox && !mismoPaciente) {
                continue;
            }
            if (!seSolapan(inicio, duracionCandidata, existente.getFechaHora(), duracion(existente))) {
                continue;
            }
            if (mismoBox) {
                throw new ReglaNegocioException(HttpStatus.CONFLICT, "box_ocupado",
                        "El box " + boxCandidato + " ya está ocupado en ese horario.");
            }
            throw new ReglaNegocioException(HttpStatus.CONFLICT, "paciente_ocupado",
                    "El paciente ya tiene una atención reservada que se cruza con ese horario.");
        }
    }

    private int duracion(Atencion atencion) {
        Integer duracion = atencion.getDuracionMin();
        return duracion != null && duracion > 0 ? duracion : DURACION_DEFAULT_MIN;
    }

    private boolean seSolapan(LocalDateTime inicioA, int duracionA,
                              LocalDateTime inicioB, int duracionB) {
        if (inicioB == null) {
            return false;
        }
        LocalDateTime finA = inicioA.plusMinutes(duracionA);
        LocalDateTime finB = inicioB.plusMinutes(duracionB);
        return inicioA.isBefore(finB) && inicioB.isBefore(finA);
    }

    private String normalizarEstado(String estado) {
        return estado == null ? "" : estado.trim().toUpperCase(Locale.ROOT);
    }

    private String normalizarBox(String codigoBox) {
        if (codigoBox == null || codigoBox.isBlank()) {
            return null;
        }
        return codigoBox.trim().toUpperCase(Locale.ROOT);
    }

    private void notificar(String tipoEvento, Atencion atencion, FlujoNotificacion flujo) {
        NotificacionPayload payload = NotificacionPayload.builder()
                .atencionId(atencion.getId())
                .pacienteId(atencion.getPacienteId())
                .pacienteNombre(atencion.getPacienteNombre())
                .to(atencion.getPacienteEmail())
                .prestacionId(atencion.getPrestacionId())
                .fechaHora(atencion.getFechaHora() != null ? atencion.getFechaHora().toString() : null)
                .estado(atencion.getEstado())
                .centroId(atencion.getCentroId())
                .subject(asunto(tipoEvento))
                .body(cuerpo(tipoEvento, atencion))
                .documento(flujo == FlujoNotificacion.RECORD ? "RESUMEN_ATENCION" : null)
                .build();

        switch (flujo) {
            case ADMISSION -> notificationPublisher.publicarAdmision(tipoEvento, payload);
            case EMAIL -> notificationPublisher.publicarEmail(tipoEvento, payload);
            case RECORD -> notificationPublisher.publicarRecord(tipoEvento, payload);
        }
    }

    private String asunto(String tipoEvento) {
        return switch (tipoEvento) {
            case EVENTO_CREADA -> "VidaSalud - Atención registrada";
            case EVENTO_IMPRESA -> "VidaSalud - Resumen de atención";
            default -> "VidaSalud - Estado de atención actualizado";
        };
    }

    private String cuerpo(String tipoEvento, Atencion atencion) {
        String paciente = atencion.getPacienteNombre() != null
                ? atencion.getPacienteNombre()
                : atencion.getPacienteId();
        return switch (tipoEvento) {
            case EVENTO_CREADA -> "Hola " + paciente + ", tu atención #" + atencion.getId()
                    + " quedó registrada en estado " + atencion.getEstado() + ".";
            case EVENTO_IMPRESA -> "Hola " + paciente + ", se generó el resumen de tu atención #"
                    + atencion.getId() + ".";
            default -> "Hola " + paciente + ", tu atención #" + atencion.getId()
                    + " cambió al estado " + atencion.getEstado() + ".";
        };
    }
}
