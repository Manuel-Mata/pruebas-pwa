package com.proyecto.servicios.util;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.*;

@Documented
@Constraint(validatedBy = MaximoPalabrasValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface MaximoPalabras {
    int value() default 36;
    String message() default "El texto excede el máximo de palabras permitido";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}
