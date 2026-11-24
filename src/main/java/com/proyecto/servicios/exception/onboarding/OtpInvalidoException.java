package com.proyecto.servicios.exception.onboarding;

public class OtpInvalidoException extends RuntimeException {
    public OtpInvalidoException() {
        super("El código OTP es inválido o ha expirado.");
    }
}
