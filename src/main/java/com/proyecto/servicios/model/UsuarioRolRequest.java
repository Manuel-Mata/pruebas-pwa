package com.proyecto.servicios.model;

import com.proyecto.servicios.enums.Rol;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class UsuarioRolRequest {
    @NotNull(message = "El rol es obligatorio")
    private Rol rol;
}
