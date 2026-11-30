package com.proyecto.servicios.util;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class MaximoPalabrasValidator implements ConstraintValidator<MaximoPalabras, String> {

    private int max;

    @Override
    public void initialize(MaximoPalabras a) {
        this.max = a.value();
    }

    @Override
    public boolean isValid(String valor, ConstraintValidatorContext ctx) {
        if (valor == null || valor.isBlank()) return true;
        return valor.trim().split("\\s+").length <= max;
    }
}
