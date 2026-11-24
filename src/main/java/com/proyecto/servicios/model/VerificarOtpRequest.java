package com.proyecto.servicios.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class VerificarOtpRequest {

    @NotBlank(message = "El correo es obligatorio")
    @Size(max = 100)
    private String correo;

    @NotBlank(message = "El código OTP es obligatorio")
    @Size(min = 6, max = 6, message = "El código OTP debe tener exactamente 6 dígitos")
    private String codigo;
}
