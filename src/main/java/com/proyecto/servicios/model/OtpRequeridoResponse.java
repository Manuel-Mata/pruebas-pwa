package com.proyecto.servicios.model;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter @Setter @NoArgsConstructor
public class OtpRequeridoResponse extends GenericResponse {
    private boolean requiere2fa = true;
    /** EMAIL = código enviado al correo; TOTP = código de Google Authenticator. */
    private String metodo = "EMAIL";
}
