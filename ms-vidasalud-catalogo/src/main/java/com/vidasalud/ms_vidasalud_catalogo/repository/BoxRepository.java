package com.vidasalud.ms_vidasalud_catalogo.repository;

import com.vidasalud.ms_vidasalud_catalogo.model.Box;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BoxRepository extends JpaRepository<Box, Long> {

    List<Box> findByCentroId(Long centroId);

    List<Box> findByCentroIdAndActivoTrue(Long centroId);

    Optional<Box> findByCodigo(String codigo);

    boolean existsByCodigo(String codigo);

    long countByCentroId(Long centroId);
}
