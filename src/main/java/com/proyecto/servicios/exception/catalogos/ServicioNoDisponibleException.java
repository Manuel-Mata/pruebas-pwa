package com.proyecto.servicios.exception.catalogos;

import com.proyecto.servicios.exception.onboarding.OnboardingException;

import org.springframework.http.HttpStatus;

public class ServicioNoDisponibleException extends OnboardingException {
    public ServicioNoDisponibleException() {
        super("El servicio de consulta de código postal no está disponible temporalmente. Intenta en unos momentos.",
                HttpStatus.SERVICE_UNAVAILABLE);
    }

    public ServicioNoDisponibleException(String message) {
        super(message, HttpStatus.SERVICE_UNAVAILABLE);
    }
}
