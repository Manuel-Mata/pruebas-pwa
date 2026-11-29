package com.proyecto.servicios.repositorys.catalogos;

import com.proyecto.servicios.entity.catalogos.Puesto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PuestoRepository extends JpaRepository<Puesto, Long> {
    List<Puesto> findByActivoTrue();
}
