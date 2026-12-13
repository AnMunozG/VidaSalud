package com.vidasalud.ms_vidasalud_catalogo.service;

import com.vidasalud.ms_vidasalud_catalogo.model.Box;
import com.vidasalud.ms_vidasalud_catalogo.repository.BoxRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class BoxService {

    @Autowired
    private BoxRepository repository;

    public List<Box> obtenerTodos() {
        return repository.findAll();
    }

    public List<Box> obtenerPorCentro(Long centroId) {
        return repository.findByCentroId(centroId);
    }

    public Optional<Box> obtenerPorId(Long id) {
        return repository.findById(id);
    }

    public Optional<Box> obtenerPorCodigo(String codigo) {
        return repository.findByCodigo(codigo);
    }

    public Box guardar(Box box) {
        if (box.getActivo() == null) {
            box.setActivo(true);
        }
        if (box.getTipo() == null || box.getTipo().isBlank()) {
            box.setTipo("atencion");
        }
        if (box.getCentroId() == null) {
            throw new IllegalArgumentException("El centro es obligatorio para crear un box.");
        }
        if (box.getNombre() == null || box.getNombre().isBlank()) {
            throw new IllegalArgumentException("El nombre del box es obligatorio.");
        }
        if (box.getCodigo() == null || box.getCodigo().isBlank()) {
            box.setCodigo(generarCodigo(box.getCentroId()));
        }
        box.setCodigo(box.getCodigo().trim().toUpperCase(Locale.ROOT));
        return repository.save(box);
    }

    /**
     * Actualización parcial: solo aplica los campos enviados. Sirve tanto para
     * el PUT completo como para el PATCH de activar/desactivar de la UI.
     */
    public Optional<Box> actualizar(Long id, Box detalles) {
        return repository.findById(id).map(existente -> {
            if (detalles.getNombre() != null && !detalles.getNombre().isBlank()) {
                existente.setNombre(detalles.getNombre());
            }
            if (detalles.getCentroId() != null) {
                existente.setCentroId(detalles.getCentroId());
            }
            if (detalles.getTipo() != null && !detalles.getTipo().isBlank()) {
                existente.setTipo(detalles.getTipo());
            }
            if (detalles.getActivo() != null) {
                existente.setActivo(detalles.getActivo());
            }
            if (detalles.getCodigo() != null && !detalles.getCodigo().isBlank()) {
                existente.setCodigo(detalles.getCodigo().trim().toUpperCase(Locale.ROOT));
            }
            return repository.save(existente);
        });
    }

    public boolean eliminar(Long id) {
        if (repository.existsById(id)) {
            repository.deleteById(id);
            return true;
        }
        return false;
    }

    /**
     * Genera un código estable para el box: BOX-&lt;centro&gt;&lt;secuencia 2 dígitos&gt;.
     * Si el código ya existe, avanza hasta encontrar uno libre.
     */
    private String generarCodigo(Long centroId) {
        long secuencia = repository.countByCentroId(centroId) + 1;
        String codigo;
        do {
            codigo = String.format("BOX-%d%02d", centroId, secuencia);
            secuencia++;
        } while (repository.existsByCodigo(codigo));
        return codigo;
    }
}
