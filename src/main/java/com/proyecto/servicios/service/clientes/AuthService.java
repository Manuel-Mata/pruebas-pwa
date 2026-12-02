package com.proyecto.servicios.service.clientes;

import com.proyecto.servicios.entity.clientes.Usuario;
import com.proyecto.servicios.exception.onboarding.CuentaBloqueadaException;
import com.proyecto.servicios.exception.onboarding.CredencialesInvalidasException;
import com.proyecto.servicios.exception.onboarding.UsuarioInactivoException;
import com.proyecto.servicios.model.LoginRequest;
import com.proyecto.servicios.model.LoginResponse;
import com.proyecto.servicios.model.OtpRequeridoResponse;
import com.proyecto.servicios.repositorys.clientes.UsuarioRepository;
import com.proyecto.servicios.security.JwtService;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final OtpService otpService;
    private final EmailService emailService;
    private final TotpService totpService;
    
    @Value("${auth.max-intentos:3}")
    private int maxIntentos;
    
    private String hashFicticio;

    @PostConstruct
    void iniciar() {
        hashFicticio = passwordEncoder.encode("ContrasenaFicticia#1");
    }

    public OtpRequeridoResponse login(LoginRequest request) {
        log.info("Inicio de autenticación");
        String correo = request.getCorreo().trim().toLowerCase(Locale.ROOT);
        Usuario usuario = usuarioRepository.findByCorreo(correo).orElse(null);

        // Se compara siempre contra algún hash, para que el tiempo de respuesta no delate si el usuario existe
        String hash = (usuario != null) ? usuario.getPasswordHash() : hashFicticio;
        boolean coincide = passwordEncoder.matches(request.getPassword(), hash);

        if (usuario != null) {
            if (!Boolean.TRUE.equals(usuario.getActivo())) {
                log.warn("Autenticación denegada: usuario inactivo. usuarioId={}", usuario.getId());
                throw new UsuarioInactivoException();
            }

            if (!coincide) {
                usuario.setIntentosFallidos(usuario.getIntentosFallidos() + 1);
                if (usuario.getIntentosFallidos() >= maxIntentos) {
                    usuario.setActivo(false);
                    usuarioRepository.save(usuario);
                    log.warn("Cuenta bloqueada por superar {} intentos fallidos. usuarioId={}", maxIntentos, usuario.getId());
                    throw new CuentaBloqueadaException();
                }
                usuarioRepository.save(usuario);
                log.warn("Autenticación fallida: credenciales inválidas");
                throw new CredencialesInvalidasException();
            } else {
                if (usuario.getIntentosFallidos() > 0) {
                    usuario.setIntentosFallidos(0);
                    usuarioRepository.save(usuario);
                }
            }
        } else {
            if (!coincide) {
                log.warn("Autenticación fallida: usuario no existe");
                throw new CredencialesInvalidasException();
            }
        }

        OtpRequeridoResponse respuesta = new OtpRequeridoResponse();
        respuesta.setCodigo(200);
        respuesta.setRequiere2fa(true);

        if (Boolean.TRUE.equals(usuario.getTotpHabilitado())) {
            // 2FA con Google Authenticator: no se envía correo, el código vive en la app del usuario.
            respuesta.setMetodo("TOTP");
            respuesta.setMensaje("Ingresa el código de tu app Google Authenticator.");
            log.info("Se requiere código TOTP. usuarioId={}", usuario.getId());
            return respuesta;
        }

        // Generar y enviar OTP por correo
        String codigo = otpService.generarYGuardar(usuario.getId());
        emailService.enviarOtp(usuario.getCorreo(), codigo);

        respuesta.setMetodo("EMAIL");
        respuesta.setMensaje("Código de verificación enviado a tu correo.");
        log.info("OTP enviado. usuarioId={}", usuario.getId());
        return respuesta;
    }

    public LoginResponse verificarOtp(String correo, String codigoIngresado) {
        correo = correo.trim().toLowerCase(Locale.ROOT);
        Usuario usuario = usuarioRepository.findByCorreo(correo)
                .orElseThrow(CredencialesInvalidasException::new);

        if (!Boolean.TRUE.equals(usuario.getActivo())) {
            throw new UsuarioInactivoException();
        }

        if (Boolean.TRUE.equals(usuario.getTotpHabilitado())) {
            // Valida el código de Google Authenticator
            if (!totpService.verificar(usuario.getTotpSecret(), codigoIngresado)) {
                usuario.setIntentosFallidos(usuario.getIntentosFallidos() + 1);
                if (usuario.getIntentosFallidos() >= maxIntentos) {
                    usuario.setActivo(false);
                    usuarioRepository.save(usuario);
                    log.warn("Cuenta bloqueada por códigos TOTP incorrectos. usuarioId={}", usuario.getId());
                    throw new CuentaBloqueadaException();
                }
                usuarioRepository.save(usuario);
                throw new com.proyecto.servicios.exception.onboarding.OtpInvalidoException();
            }
        } else {
            // Valida el OTP del correo (lanza excepción si falla)
            otpService.validar(usuario.getId(), codigoIngresado);
        }

        // Fase 4: generar el token UNA vez y registrarlo como el único activo
        String token = jwtService.generar(usuario);
        usuarioRepository.actualizarTokenActivo(usuario.getId(), token);

        // Devuelve el JWT
        LoginResponse respuesta = new LoginResponse();
        respuesta.setCodigo(200);
        respuesta.setMensaje("Autenticación exitosa.");
        respuesta.setToken(token);
        respuesta.setTipo("Bearer");
        respuesta.setExpiraEnSegundos(jwtService.segundosDeVigencia());
        log.info("Login completado con 2FA. usuarioId={}", usuario.getId());
        return respuesta;
    }
}
