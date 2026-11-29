package com.proyecto.servicios.model;

import com.proyecto.servicios.util.Patrones;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter @Setter
public class CuentaSaldoRequest {

    @NotBlank(message = "El número de cuenta es obligatorio")
    @Pattern(regexp = Patrones.NUMERO_CUENTA, message = "El número de cuenta debe tener 10 dígitos")
    private String numeroCuenta;

    @NotNull(message = "El saldo es obligatorio")
    @DecimalMin(value = "0.00", message = "El saldo no puede ser negativo")
    @Digits(integer = 12, fraction = 2, message = "El saldo admite hasta 12 enteros y 2 decimales")
    private BigDecimal saldo;
}
