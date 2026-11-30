package com.proyecto.servicios.exception;

import com.fasterxml.jackson.databind.exc.MismatchedInputException;
import com.fasterxml.jackson.databind.exc.UnrecognizedPropertyException;
import com.proyecto.servicios.exception.onboarding.CorreoDuplicadoException;
import com.proyecto.servicios.exception.onboarding.CurpDuplicadaException;
import com.proyecto.servicios.exception.onboarding.OnboardingException;
import com.proyecto.servicios.exception.onboarding.OtpInvalidoException;
import com.proyecto.servicios.exception.onboarding.OtpMaxIntentosException;
import com.proyecto.servicios.exception.onboarding.RfcDuplicadoException;
import com.proyecto.servicios.model.GenericResponse;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.postgresql.util.PSQLException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.mapping.PropertyReferenceException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpMediaTypeNotAcceptableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.*;
import java.util.function.Supplier;
import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Map<String, Supplier<OnboardingException>> DUPLICADOS = Map.of(
            "uq_clientes_curp", CurpDuplicadaException::new,
            "uq_clientes_rfc", RfcDuplicadoException::new,
            "uq_clientes_correo", CorreoDuplicadoException::new,
            "uq_usuarios_correo", CorreoDuplicadoException::new
    );

    @ExceptionHandler(OnboardingException.class)
    public ResponseEntity<GenericResponse<Void>> handleOnboardingException(OnboardingException ex) {
        log.warn("Excepción de negocio: {} - Status: {}", ex.getMessage(), ex.getStatus());
        return ResponseEntity.status(ex.getStatus())
                .body(GenericResponse.error(ex.getStatus().value(), ex.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<GenericResponse<Map<String, String>>> handleValidacionesDto(MethodArgumentNotValidException ex) {
        log.warn("Error de validación en DTO");
        Map<String, String> errores = new TreeMap<>();
        for (FieldError e : ex.getBindingResult().getFieldErrors()) {
            errores.merge(e.getField(), e.getDefaultMessage(), (a, b) -> a + "; " + b);
        }
        String mensaje = "Por favor revisa los campos marcados e inténtalo nuevamente.";
        GenericResponse<Map<String, String>> response = GenericResponse.error(HttpStatus.BAD_REQUEST.value(), mensaje, errores);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<GenericResponse<Void>> handleConstraintViolation(ConstraintViolationException ex) {
        log.warn("Violación de restricción: {}", ex.getMessage());
        String detalle = ex.getConstraintViolations().stream()
                .map(ConstraintViolation::getMessage)
                .sorted()
                .collect(Collectors.joining(" "));
        String mensaje = detalle.isBlank() ? "Algunos datos no cumplen con los requisitos solicitados." : detalle;
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(GenericResponse.error(HttpStatus.BAD_REQUEST.value(), mensaje));
    }

    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<GenericResponse<Void>> handleValidacionMetodo(HandlerMethodValidationException ex) {
        log.warn("HandlerMethodValidationException capturada");
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(GenericResponse.error(HttpStatus.BAD_REQUEST.value(), "Por favor revisa la información ingresada e inténtalo de nuevo."));
    }

    @ExceptionHandler(PropertyReferenceException.class)
    public ResponseEntity<GenericResponse<Void>> handleOrdenInvalido(PropertyReferenceException ex) {
        log.warn("PropertyReferenceException: campo de orden no válido: {}", ex.getPropertyName());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(GenericResponse.error(HttpStatus.BAD_REQUEST.value(), "La opción de ordenamiento seleccionada no es válida."));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<GenericResponse<Void>> handleMessageNotReadable(HttpMessageNotReadableException ex) {
        Throwable cause = ex.getCause();

        if (cause instanceof UnrecognizedPropertyException upe) {
            log.warn("Propiedad no permitida o desconocida en JSON: {}", upe.getPropertyName());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(GenericResponse.error(HttpStatus.BAD_REQUEST.value(), "Algunos datos enviados no fueron reconocidos."));
        }

        if (cause instanceof MismatchedInputException mie) {
            String campo = mie.getPath().stream()
                    .map(r -> r.getFieldName())
                    .filter(Objects::nonNull)
                    .collect(Collectors.joining("."));
            log.warn("MismatchedInputException en campo={}: {}", campo, mie.getMessage());
            String detalle = campo.toLowerCase(Locale.ROOT).contains("fecha")
                    ? "La fecha ingresada no tiene un formato válido."
                    : "Uno de los campos ingresados no tiene el formato esperado.";
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(GenericResponse.error(HttpStatus.BAD_REQUEST.value(), detalle));
        }

        log.warn("Cuerpo JSON ilegible: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(GenericResponse.error(HttpStatus.BAD_REQUEST.value(), "No pudimos procesar la información enviada. Verifica tus datos e inténtalo de nuevo."));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<GenericResponse<Void>> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        log.warn("MethodArgumentTypeMismatchException: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(GenericResponse.error(HttpStatus.BAD_REQUEST.value(), "Uno de los datos enviados no tiene un formato válido."));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<GenericResponse<Void>> handleDataIntegrity(DataIntegrityViolationException ex) {
        String restriccion = extraerRestriccion(ex);
        log.warn("Violación de integridad en base de datos. Restricción={}", restriccion);

        if (restriccion != null) {
            Supplier<OnboardingException> duplicado = DUPLICADOS.get(restriccion);
            if (duplicado != null) {
                OnboardingException oe = duplicado.get();
                return ResponseEntity.status(oe.getStatus())
                        .body(GenericResponse.error(oe.getStatus().value(), oe.getMessage()));
            }
            if (restriccion.startsWith("ck_")) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(GenericResponse.error(HttpStatus.BAD_REQUEST.value(), "Los datos enviados no cumplen con las reglas de validación del sistema."));
            }
        }
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(GenericResponse.error(HttpStatus.CONFLICT.value(), "No fue posible guardar la información por un conflicto con los datos existentes."));
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<GenericResponse<Void>> handleMethodNotSupported(HttpRequestMethodNotSupportedException ex) {
        log.warn("Método HTTP no soportado: {}", ex.getMethod());
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED)
                .body(GenericResponse.error(HttpStatus.METHOD_NOT_ALLOWED.value(), "Esta acción no está disponible."));
    }

    @ExceptionHandler({NoResourceFoundException.class, NoHandlerFoundException.class})
    public ResponseEntity<GenericResponse<Void>> handleNoEncontrado(Exception ex) {
        log.warn("Recurso no encontrado: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(GenericResponse.error(HttpStatus.NOT_FOUND.value(), "La opción solicitada no se encuentra disponible."));
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<GenericResponse<Void>> handleMediaTypeNotSupported(HttpMediaTypeNotSupportedException ex) {
        log.warn("Media type no soportado: {}", ex.getContentType());
        return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE)
                .body(GenericResponse.error(HttpStatus.UNSUPPORTED_MEDIA_TYPE.value(), "Formato de solicitud no compatible."));
    }

    @ExceptionHandler(HttpMediaTypeNotAcceptableException.class)
    public ResponseEntity<GenericResponse<Void>> handleMediaTypeNotAcceptable(HttpMediaTypeNotAcceptableException ex) {
        log.warn("Media type no aceptable");
        return ResponseEntity.status(HttpStatus.NOT_ACCEPTABLE)
                .body(GenericResponse.error(HttpStatus.NOT_ACCEPTABLE.value(), "Formato de respuesta no compatible."));
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<GenericResponse<Void>> handleMissingParam(MissingServletRequestParameterException ex) {
        log.warn("Parámetro requerido ausente: {}", ex.getParameterName());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(GenericResponse.error(HttpStatus.BAD_REQUEST.value(), "Falta información requerida para completar la solicitud."));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<GenericResponse<Void>> handleGenerico(Exception ex) {
        String errorId = UUID.randomUUID().toString();
        log.error("Error interno del servidor no controlado [ID={}]: {}", errorId, ex.getMessage(), ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(GenericResponse.error(HttpStatus.INTERNAL_SERVER_ERROR.value(),
                        "Ocurrió un inconveniente temporal al procesar tu solicitud. Por favor intenta nuevamente en unos momentos."));
    }

    private String extraerRestriccion(DataIntegrityViolationException ex) {
        if (ex.getMostSpecificCause() instanceof PSQLException psql
                && psql.getServerErrorMessage() != null
                && psql.getServerErrorMessage().getConstraint() != null) {
            return psql.getServerErrorMessage().getConstraint().toLowerCase(Locale.ROOT);
        }
        return null;
    }

    @ExceptionHandler(CatalogoException.class)
    public ResponseEntity<GenericResponse<Void>> manejarCatalogoException(CatalogoException ex) {
        log.error("Error en integración de catálogo: {} - {}",
                ex.getClass().getSimpleName(), ex.getMessage());
        return ResponseEntity.status(ex.getStatus())
                .body(GenericResponse.error(ex.getStatus().value(), ex.getMessage()));
    }

    @ExceptionHandler(TransaccionException.class)
    public ResponseEntity<GenericResponse<Void>> manejarTransaccionException(TransaccionException ex) {
        log.error("Error en transacción GestoPago: {} - {}",
                ex.getClass().getSimpleName(), ex.getMessage());
        return ResponseEntity.status(ex.getStatus())
                .body(GenericResponse.error(ex.getStatus().value(), ex.getMessage()));
    }

    @ExceptionHandler(OtpInvalidoException.class)
    public ResponseEntity<GenericResponse<Void>> handleOtpInvalido(OtpInvalidoException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(GenericResponse.error(HttpStatus.UNAUTHORIZED.value(), ex.getMessage()));
    }

    @ExceptionHandler(OtpMaxIntentosException.class)
    public ResponseEntity<GenericResponse<Void>> handleOtpMaxIntentos(OtpMaxIntentosException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(GenericResponse.error(HttpStatus.UNAUTHORIZED.value(), ex.getMessage()));
    }
}
