package com.vidasalud.ms_vidasalud_catalogo.repository;

import com.vidasalud.ms_vidasalud_catalogo.model.Centro;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CentroRepository extends JpaRepository<Centro, Long> {
}