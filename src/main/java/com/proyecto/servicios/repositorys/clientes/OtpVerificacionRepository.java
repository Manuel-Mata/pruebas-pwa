package com.proyecto.servicios.repositorys.clientes;

import com.proyecto.servicios.entity.clientes.OtpVerificacion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

public interface OtpVerificacionRepository extends JpaRepository<OtpVerificacion, Long> {

    // Busca el OTP más reciente no usado para un usuario
    Optional<OtpVerificacion> findTopByUsuarioIdAndUsadoFalseOrderByCreadoEnDesc(Long usuarioId);

    // Invalida todos los OTPs anteriores de un usuario (cuando hace login de nuevo)
    @Modifying
    @Transactional
    @Query("UPDATE OtpVerificacion o SET o.usado = true WHERE o.usuarioId = :usuarioId AND o.usado = false")
    void invalidarOtpsPrevios(Long usuarioId);
}
