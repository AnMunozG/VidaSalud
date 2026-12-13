package com.vidasalud.ms_vidasalud_catalogo.controller;

import com.vidasalud.ms_vidasalud_catalogo.model.Box;
import com.vidasalud.ms_vidasalud_catalogo.service.BoxService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/catalogo/boxes")
public class BoxController {

    @Autowired
    private BoxService service;

    @GetMapping
    public List<Box> obtenerTodos(@RequestParam(required = false) Long centroId) {
        if (centroId != null) {
            return service.obtenerPorCentro(centroId);
        }
        return service.obtenerTodos();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Box> obtenerPorId(@PathVariable Long id) {
        return service.obtenerPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> crear(@RequestBody Box box) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(service.guardar(box));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("error", "solicitud_invalida", "mensaje", ex.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<Box> actualizar(@PathVariable Long id, @RequestBody Box box) {
        return service.actualizar(id, box)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /** PATCH parcial (la UI lo usa para activar/desactivar un box). */
    @PatchMapping("/{id}")
    public ResponseEntity<Box> actualizarParcial(@PathVariable Long id, @RequestBody Box box) {
        return service.actualizar(id, box)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        if (service.eliminar(id)) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}
