package com.proyecto.servicios.model;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class RangoSalarialResponse {
    private Long id;
    private String etiqueta;
    private BigDecimal montoMin;
    private BigDecimal montoMax;
}
