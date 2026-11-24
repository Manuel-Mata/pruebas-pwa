package com.proyecto.servicios.exception.onboarding;

public class OtpMaxIntentosException extends RuntimeException {
    public OtpMaxIntentosException() {
        super("Demasiados intentos fallidos. Vuelve a iniciar sesión para obtener un nuevo código.");
    }
}
