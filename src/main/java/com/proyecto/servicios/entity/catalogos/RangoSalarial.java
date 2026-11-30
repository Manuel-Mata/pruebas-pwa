package com.proyecto.servicios.entity.catalogos;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "rangos_salariales")
@Getter @Setter @NoArgsConstructor
public class RangoSalarial {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String etiqueta;

    @Column(name = "monto_min", nullable = false, precision = 14, scale = 2)
    private BigDecimal montoMin;

    @Column(name = "monto_max", precision = 14, scale = 2)
    private BigDecimal montoMax;

    @Column(nullable = false)
    private Boolean activo = true;
}
