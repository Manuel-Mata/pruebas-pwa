package com.proyecto.servicios.model;

import com.proyecto.servicios.util.PasswordSegura;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class CambioPasswordRequest {

    @NotBlank(message = "La contraseña actual es obligatoria")
    private String passwordActual;

    @NotBlank(message = "La nueva contraseña es obligatoria")
    @PasswordSegura
    private String passwordNueva;
}
