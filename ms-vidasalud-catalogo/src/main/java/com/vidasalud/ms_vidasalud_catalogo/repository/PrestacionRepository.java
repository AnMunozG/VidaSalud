package com.vidasalud.ms_vidasalud_catalogo.repository;

import com.vidasalud.ms_vidasalud_catalogo.model.Prestacion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PrestacionRepository extends JpaRepository<Prestacion, Long> {
}