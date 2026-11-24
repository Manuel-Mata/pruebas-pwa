package com.proyecto.servicios.repositorys.clientes;

import com.proyecto.servicios.entity.clientes.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, Long>, JpaSpecificationExecutor<Usuario> {
    Optional<Usuario> findByCorreo(String correo);
    Optional<Usuario> findByClienteId(Long clienteId);
    boolean existsByCorreo(String correo);

    @Modifying
    @Transactional
    @Query("UPDATE Usuario u SET u.tokenActivo = :token WHERE u.id = :usuarioId")
    void actualizarTokenActivo(@Param("usuarioId") Long usuarioId, @Param("token") String token);
}
