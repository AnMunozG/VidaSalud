package com.vidasalud.ms_vidasalud_catalogo.service;

import com.vidasalud.ms_vidasalud_catalogo.model.Centro;
import com.vidasalud.ms_vidasalud_catalogo.repository.CentroRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class CentroService {

    @Autowired
    private CentroRepository repository;

    public List<Centro> obtenerTodos() {
        return repository.findAll();
    }

    public Optional<Centro> obtenerPorId(Long id) {
        return repository.findById(id);
    }

    public Centro guardar(Centro centro) {
        if (centro.getActiva() == null) {
            centro.setActiva(true);
        }
        return repository.save(centro);
    }

    public Optional<Centro> actualizar(Long id, Centro detalles) {
        return repository.findById(id).map(existente -> {
            existente.setNombre(detalles.getNombre());
            existente.setTipo(detalles.getTipo());
            existente.setDireccion(detalles.getDireccion());
            existente.setCiudad(detalles.getCiudad());
            existente.setTelefono(detalles.getTelefono());
            existente.setActiva(detalles.getActiva());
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
}