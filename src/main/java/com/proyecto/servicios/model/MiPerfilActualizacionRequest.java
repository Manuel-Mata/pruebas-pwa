package com.proyecto.servicios.model;

import com.proyecto.servicios.enums.EstadoCivil;
import com.proyecto.servicios.enums.Nacionalidad;
import com.proyecto.servicios.enums.Sexo;
import com.proyecto.servicios.util.MaximoPalabras;
import com.proyecto.servicios.util.Patrones;
import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter @Setter
public class MiPerfilActualizacionRequest {

    @Size(min = 2, max = 255, message = "El nombre debe tener entre 2 y 255 caracteres")
    @MaximoPalabras(value = 36, message = "El nombre no puede exceder 36 palabras")
    @Pattern(regexp = Patrones.NOMBRE, message = "El nombre contiene caracteres no permitidos")
    private String nombre;

    @Size(max = 255, message = "El segundo nombre debe tener máximo 255 caracteres")
    @MaximoPalabras(value = 36, message = "El segundo nombre no puede exceder 36 palabras")
    @Pattern(regexp = Patrones.NOMBRE, message = "El segundo nombre contiene caracteres no permitidos")
    private String segundoNombre;

    @Size(min = 2, max = 255, message = "El apellido paterno debe tener entre 2 y 255 caracteres")
    @MaximoPalabras(value = 36, message = "El apellido paterno no puede exceder 36 palabras")
    @Pattern(regexp = Patrones.NOMBRE, message = "El apellido paterno contiene caracteres no permitidos")
    private String apellidoPaterno;

    @Size(min = 2, max = 255, message = "El apellido materno debe tener entre 2 y 255 caracteres")
    @MaximoPalabras(value = 36, message = "El apellido materno no puede exceder 36 palabras")
    @Pattern(regexp = Patrones.NOMBRE, message = "El apellido materno contiene caracteres no permitidos")
    private String apellidoMaterno;

    @Null(message = "La CURP no puede modificarse")
    private String curp;

    @Null(message = "El RFC no puede modificarse")
    private String rfc;

    @Past(message = "La fecha de nacimiento debe ser en el pasado")
    private LocalDate fechaNacimiento;

    private Sexo sexo;
    private Nacionalidad nacionalidad;
    private EstadoCivil estadoCivil;

    @Pattern(regexp = Patrones.TELEFONO, message = "El teléfono móvil debe tener 10 dígitos numéricos")
    private String telefonoMovil;

    @Pattern(regexp = Patrones.TELEFONO, message = "El teléfono alterno debe tener 10 dígitos numéricos")
    private String telefonoAlterno;

    @Email(message = "El formato del correo es inválido")
    @Size(max = 100, message = "El correo no puede exceder 100 caracteres")
    private String correo;

    @DecimalMin(value = "0.0", inclusive = false, message = "El ingreso mensual debe ser mayor a cero")
    @Digits(integer = 10, fraction = 2, message = "El ingreso mensual admite hasta 10 enteros y 2 decimales")
    private BigDecimal ingresoMensual;

    @Size(max = 100, message = "La ocupación debe tener máximo 100 caracteres")
    @Pattern(regexp = Patrones.TEXTO_LIBRE, message = "La ocupación contiene caracteres no permitidos")
    private String ocupacion;

    @Size(max = 100, message = "La empresa debe tener máximo 100 caracteres")
    @Pattern(regexp = Patrones.TEXTO_LIBRE, message = "La empresa contiene caracteres no permitidos")
    private String empresa;

    @Size(max = 100, message = "La calle debe tener máximo 100 caracteres")
    @Pattern(regexp = Patrones.TEXTO_LIBRE, message = "La calle contiene caracteres no permitidos")
    private String calle;

    @Size(max = 20, message = "El número exterior debe tener máximo 20 caracteres")
    @Pattern(regexp = Patrones.TEXTO_LIBRE, message = "El número exterior contiene caracteres no permitidos")
    private String numeroExterior;

    @Size(max = 20, message = "El número interior debe tener máximo 20 caracteres")
    @Pattern(regexp = Patrones.TEXTO_LIBRE, message = "El número interior contiene caracteres no permitidos")
    private String numeroInterior;

    @Size(max = 50, message = "La colonia debe tener máximo 50 caracteres")
    @Pattern(regexp = Patrones.TEXTO_LIBRE, message = "La colonia contiene caracteres no permitidos")
    private String colonia;

    @Pattern(regexp = Patrones.CP, message = "El código postal debe tener 5 dígitos")
    private String cp;

    public ClienteActualizacionRequest toClienteActualizacionRequest(Long clienteId) {
        ClienteActualizacionRequest req = new ClienteActualizacionRequest();
        req.setId(clienteId);
        req.setNombre(nombre);
        req.setSegundoNombre(segundoNombre);
        req.setApellidoPaterno(apellidoPaterno);
        req.setApellidoMaterno(apellidoMaterno);
        req.setCurp(curp);
        req.setRfc(rfc);
        req.setFechaNacimiento(fechaNacimiento);
        req.setSexo(sexo);
        req.setNacionalidad(nacionalidad);
        req.setEstadoCivil(estadoCivil);
        req.setTelefonoMovil(telefonoMovil);
        req.setTelefonoAlterno(telefonoAlterno);
        req.setCorreo(correo);
        req.setIngresoMensual(ingresoMensual);
        req.setOcupacion(ocupacion);
        req.setEmpresa(empresa);
        req.setCalle(calle);
        req.setNumeroExterior(numeroExterior);
        req.setNumeroInterior(numeroInterior);
        req.setColonia(colonia);
        req.setCp(cp);
        return req;
    }
}
