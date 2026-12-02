package com.proyecto.servicios.model;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class TotpSetupResponse {
    /** Secreto Base32 para captura manual en Google Authenticator. */
    private String secreto;
    /** Contenido del QR (otpauth://...). */
    private String otpauthUri;
}
