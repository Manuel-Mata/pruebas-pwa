package com.proyecto.servicios.service.clientes;

import com.proyecto.servicios.entity.clientes.OtpVerificacion;
import com.proyecto.servicios.exception.onboarding.OtpInvalidoException;
import com.proyecto.servicios.exception.onboarding.OtpMaxIntentosException;
import com.proyecto.servicios.repositorys.clientes.OtpVerificacionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class OtpService {

    private final OtpVerificacionRepository otpRepo;

    @Value("${otp.expiracion-minutos}")
    private int expiracionMinutos;

    @Value("${otp.max-intentos}")
    private int maxIntentos;

    private final SecureRandom random = new SecureRandom();

    /**
     * Genera un nuevo OTP para el usuario, invalida los anteriores y lo guarda.
     * 
     * @return el código de 6 dígitos como String
     */
    @Transactional
    public String generarYGuardar(Long usuarioId) {
        // Invalida cualquier OTP pendiente anterior
        otpRepo.invalidarOtpsPrevios(usuarioId);

        String codigo = String.format("%06d", random.nextInt(1_000_000));

        OtpVerificacion otp = OtpVerificacion.builder()
                .usuarioId(usuarioId)
                .codigo(codigo)
                .expiraEn(LocalDateTime.now().plusMinutes(expiracionMinutos))
                .usado(false)
                .intentosFallidos(0)
                .creadoEn(LocalDateTime.now())
                .build();

        otpRepo.save(otp);
        log.info("OTP generado para usuarioId={}", usuarioId);
        return codigo;
    }

    /**
     * Valida el código OTP. Lanza excepción si es inválido o si se superaron los
     * intentos.
     */
    @Transactional
    public void validar(Long usuarioId, String codigoIngresado) {
        OtpVerificacion otp = otpRepo
                .findTopByUsuarioIdAndUsadoFalseOrderByCreadoEnDesc(usuarioId)
                .orElseThrow(OtpInvalidoException::new);
        if (LocalDateTime.now().isAfter(otp.getExpiraEn())) {
            otp.setUsado(true);
            otpRepo.save(otp);
            throw new OtpInvalidoException();
        }

        if (otp.getIntentosFallidos() >= maxIntentos) {
            throw new OtpMaxIntentosException();
        }

        if (!otp.getCodigo().equals(codigoIngresado)) {
            otp.setIntentosFallidos(otp.getIntentosFallidos() + 1);
            otpRepo.save(otp);

            if (otp.getIntentosFallidos() >= maxIntentos) {
                throw new OtpMaxIntentosException();
            }
            throw new OtpInvalidoException();
        }

        // Código correcto — marcar como usado
        otp.setUsado(true);
        otpRepo.save(otp);
        log.info("OTP validado correctamente para usuarioId={}", usuarioId);
    }
}
