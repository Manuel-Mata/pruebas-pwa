package com.proyecto.servicios.model.transaccion;

import com.proyecto.servicios.enums.EstadoTransaccion;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class TransaccionResponse {
    private Long id;
    private String upc;
    private EstadoTransaccion estado;
    private BigDecimal monto;
    private String idTxGestoPago;
    private String numAutorizacion;
    private String mensaje;
    private LocalDateTime fechaSolicitud;
    private String productoNombre;
    private String servicioNombre;
    private String referenciaPago;
    private Integer idServicio;
    private Integer idProducto;
    /** Leyenda del producto definida en el catálogo de GestoPago (puede ser null). */
    private String leyenda;
    /** true si el comprobante se envió por correo al cliente. */
    private Boolean ticketEnviado;

    public TransaccionResponse(Long id, String upc, EstadoTransaccion estado, BigDecimal monto,
                               String idTxGestoPago, String numAutorizacion, String mensaje,
                               LocalDateTime fechaSolicitud, String productoNombre, String servicioNombre,
                               String referenciaPago, Integer idServicio, Integer idProducto) {
        this(id, upc, estado, monto, idTxGestoPago, numAutorizacion, mensaje, fechaSolicitud,
                productoNombre, servicioNombre, referenciaPago, idServicio, idProducto, null, null);
    }
}
