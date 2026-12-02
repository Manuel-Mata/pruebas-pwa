package com.proyecto.servicios.service.clientes;

import com.proyecto.servicios.entity.clientes.Usuario;
import com.proyecto.servicios.exception.onboarding.CredencialesInvalidasException;
import com.proyecto.servicios.exception.onboarding.OtpInvalidoException;
import com.proyecto.servicios.model.TotpSetupResponse;
import com.proyecto.servicios.repositorys.clientes.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class TotpCuentaService {

    private final UsuarioRepository usuarioRepository;
    private final TotpService totpService;

    @Transactional(readOnly = true)
    public boolean estaHabilitado(String correo) {
        return Boolean.TRUE.equals(buscar(correo).getTotpHabilitado());
    }

    /** Genera un secreto nuevo (aún no habilitado) y devuelve lo necesario para el QR. */
    @Transactional
    public TotpSetupResponse iniciarConfiguracion(String correo) {
        Usuario usuario = buscar(correo);
        String secreto = totpService.generarSecreto();
        usuario.setTotpSecret(secreto);
        usuario.setTotpHabilitado(false);
        usuarioRepository.save(usuario);
        log.info("Configuración TOTP iniciada. usuarioId={}", usuario.getId());
        return new TotpSetupResponse(secreto, totpService.construirUri(usuario.getCorreo(), secreto));
    }

    /** Confirma el primer código de la app y activa el 2FA con Google Authenticator. */
    @Transactional
    public void habilitar(String correo, String codigo) {
        Usuario usuario = buscar(correo);
        if (usuario.getTotpSecret() == null || !totpService.verificar(usuario.getTotpSecret(), codigo)) {
            throw new OtpInvalidoException();
        }
        usuario.setTotpHabilitado(true);
        usuarioRepository.save(usuario);
        log.info("TOTP habilitado. usuarioId={}", usuario.getId());
    }

    /** Desactiva Google Authenticator; exige un código válido para evitar que lo apague otra persona. */
    @Transactional
    public void deshabilitar(String correo, String codigo) {
        Usuario usuario = buscar(correo);
        if (!Boolean.TRUE.equals(usuario.getTotpHabilitado())
                || !totpService.verificar(usuario.getTotpSecret(), codigo)) {
            throw new OtpInvalidoException();
        }
        usuario.setTotpHabilitado(false);
        usuario.setTotpSecret(null);
        usuarioRepository.save(usuario);
        log.info("TOTP deshabilitado. usuarioId={}", usuario.getId());
    }

    private Usuario buscar(String correo) {
        return usuarioRepository.findByCorreo(correo).orElseThrow(CredencialesInvalidasException::new);
    }
}
