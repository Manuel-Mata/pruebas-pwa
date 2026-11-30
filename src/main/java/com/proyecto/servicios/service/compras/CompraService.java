package com.proyecto.servicios.service.compras;

import com.proyecto.servicios.model.transaccion.TransaccionResponse;
import com.proyecto.servicios.model.transaccion.TransaccionSolicitudRequest;

import java.util.List;

public interface CompraService {

    /**
     * Realiza una compra reutilizando el flujo de transacciones (sendTx).
     * A diferencia de POST /transacciones, si GestoPago no está disponible NO
     * propaga el error: deja el movimiento como FALLIDA y responde con él.
     */
    TransaccionResponse comprar(TransaccionSolicitudRequest request, String correoAutenticado);

    /** Historial de compras del usuario autenticado, de la más reciente a la más antigua. */
    List<TransaccionResponse> historial(String correoAutenticado);
}
