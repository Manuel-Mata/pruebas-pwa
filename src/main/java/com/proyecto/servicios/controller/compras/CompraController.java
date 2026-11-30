package com.proyecto.servicios.controller.compras;

import com.proyecto.servicios.model.GenericResponse;
import com.proyecto.servicios.model.transaccion.TransaccionResponse;
import com.proyecto.servicios.model.transaccion.TransaccionSolicitudRequest;
import com.proyecto.servicios.service.compras.CompraService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/compras")
@RequiredArgsConstructor
public class CompraController {

    private final CompraService compraService;

    /** POST /compras — Realiza una compra. Requiere JWT. */
    @PostMapping
    public ResponseEntity<GenericResponse<TransaccionResponse>> comprar(
            @Valid @RequestBody TransaccionSolicitudRequest request,
            Authentication authentication) {
        TransaccionResponse respuesta = compraService.comprar(request, authentication.getName());
        return ResponseEntity.ok(GenericResponse.exito("Compra procesada.", respuesta));
    }

    /** GET /compras/historial — Compras del usuario autenticado. */
    @GetMapping("/historial")
    public ResponseEntity<GenericResponse<List<TransaccionResponse>>> historial(
            Authentication authentication) {
        List<TransaccionResponse> historial = compraService.historial(authentication.getName());
        return ResponseEntity.ok(GenericResponse.exito("Historial obtenido.", historial));
    }
}
