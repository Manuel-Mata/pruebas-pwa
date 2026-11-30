package com.proyecto.servicios.model.externo;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;
import java.util.List;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class PostaliCpResponse {
    private String cp;
    private String estado;
    private String municipio;
    private List<AsentamientoResponse> asentamientos;

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class AsentamientoResponse {
        private String nombre;
        private String zona;
        private String asenta_slug;
    }
}
