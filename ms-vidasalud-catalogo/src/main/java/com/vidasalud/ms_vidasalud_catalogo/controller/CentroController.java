package com.vidasalud.ms_vidasalud_catalogo.controller;

import com.vidasalud.ms_vidasalud_catalogo.model.Centro;
import com.vidasalud.ms_vidasalud_catalogo.service.CentroService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/catalogo/centros")
public class CentroController {

    @Autowired
    private CentroService service;

    @GetMapping
    public List<Centro> obtenerTodos() {
        return service.obtenerTodos();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Centro> obtenerPorId(@PathVariable Long id) {
        return service.obtenerPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Centro> crear(@RequestBody Centro centro) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.guardar(centro));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Centro> actualizar(@PathVariable Long id, @RequestBody Centro centro) {
        return service.actualizar(id, centro)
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