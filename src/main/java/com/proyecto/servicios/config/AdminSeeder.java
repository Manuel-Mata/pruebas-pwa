package com.proyecto.servicios.config;

import com.proyecto.servicios.enums.Rol;
import com.proyecto.servicios.repositorys.clientes.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Slf4j
@Component
@RequiredArgsConstructor
public class AdminSeeder implements ApplicationRunner {

    private final UsuarioRepository usuarioRepository;

    @Value("${admin.seed.correo:}")
    private String correoAdmin;

    @Override
    public void run(ApplicationArguments args) {
        if (correoAdmin == null || correoAdmin.isBlank()) return;
        String correo = correoAdmin.trim().toLowerCase(Locale.ROOT);
        usuarioRepository.findByCorreo(correo).ifPresentOrElse(u -> {
            if (u.getRol() != Rol.ADMIN) {
                u.setRol(Rol.ADMIN);
                usuarioRepository.save(u);
                log.info("AdminSeeder: usuario {} promovido a ADMIN", correo);
            }
        }, () -> log.info("AdminSeeder: aún no existe el usuario {}; regístralo y reinicia para promoverlo.", correo));
    }
}
