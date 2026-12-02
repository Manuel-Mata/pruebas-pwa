package com.proyecto.servicios.service.compras;

import com.proyecto.servicios.entity.clientes.Usuario;
import com.proyecto.servicios.entity.mongo.ProductoCatalogo;
import com.proyecto.servicios.entity.transacciones.Transaccion;
import com.proyecto.servicios.enums.EstadoTransaccion;
import com.proyecto.servicios.exception.AutenticacionGestoPagoException;
import com.proyecto.servicios.exception.ComunicacionGestoPagoException;
import com.proyecto.servicios.exception.RespuestaNoExitosaGestoPagoException;
import com.proyecto.servicios.exception.TimeoutGestoPagoException;
import com.proyecto.servicios.exception.onboarding.UsuarioNoEncontradoException;
import com.proyecto.servicios.model.transaccion.TransaccionResponse;
import com.proyecto.servicios.model.transaccion.TransaccionSolicitudRequest;
import com.proyecto.servicios.repositorys.clientes.UsuarioRepository;
import com.proyecto.servicios.repositorys.mongo.CatalogoSnapshotRepository;
import com.proyecto.servicios.service.clientes.EmailService;
import com.proyecto.servicios.repositorys.transacciones.TransaccionRepository;
import com.proyecto.servicios.service.transacciones.TransaccionPersistenciaService;
import com.proyecto.servicios.service.transacciones.TransaccionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class CompraServiceImpl implements CompraService {

    private final TransaccionService transaccionService;
    private final TransaccionPersistenciaService persistenciaService;
    private final TransaccionRepository transaccionRepository;
    private final UsuarioRepository usuarioRepository;
    private final CatalogoSnapshotRepository catalogoSnapshotRepository;
    private final EmailService emailService;

    @Override
    public TransaccionResponse comprar(TransaccionSolicitudRequest request, String correoAutenticado) {
        TransaccionResponse respuesta = procesarCompra(request, correoAutenticado);
        return completarTicket(respuesta, correoAutenticado);
    }

    /** Agrega la leyenda de GestoPago y envía el comprobante por correo (sin romper la compra si falla). */
    private TransaccionResponse completarTicket(TransaccionResponse respuesta, String correo) {
        try {
            respuesta.setLeyenda(buscarLeyenda(respuesta.getIdServicio(), respuesta.getIdProducto()));
        } catch (Exception e) {
            log.warn("No se pudo obtener la leyenda del catálogo: {}", e.getMessage());
        }
        boolean enviado = false;
        try {
            enviado = emailService.enviarTicket(correo, respuesta);
        } catch (Exception e) {
            log.warn("No se pudo enviar el ticket por correo: {}", e.getMessage());
        }
        respuesta.setTicketEnviado(enviado);
        return respuesta;
    }

    private String buscarLeyenda(Integer idServicio, Integer idProducto) {
        return catalogoSnapshotRepository.findFirstByOrderByFechaSincronizacionDesc()
                .flatMap(s -> s.getProductos().stream()
                        .filter(p -> Objects.equals(p.getIdServicio(), idServicio)
                                && Objects.equals(p.getIdProducto(), idProducto))
                        .map(ProductoCatalogo::getLegend)
                        .filter(l -> l != null && !l.isBlank())
                        .findFirst())
                .orElse(null);
    }

    private TransaccionResponse procesarCompra(TransaccionSolicitudRequest request, String correoAutenticado) {
        try {
            // Camino feliz: procesar() ya persiste y debita; devuelve EXITOSA
            // (o FALLIDA si GestoPago respondió un código de no-éxito).
            return transaccionService.procesar(request, correoAutenticado);

        } catch (AutenticacionGestoPagoException | ComunicacionGestoPagoException
                 | TimeoutGestoPagoException | RespuestaNoExitosaGestoPagoException e) {
            // GestoPago no está disponible (caído/sin token/timeout/respuesta no exitosa).
            // procesar() ya guardó el intento por su upc; lo recuperamos y garantizamos
            // que quede como FALLIDA sin devolver 401 al cliente.
            log.warn("GestoPago no disponible para upc={}: {}. Se registra como FALLIDA.",
                    request.getIdempotencyKey(), e.getMessage());

            Transaccion tx = transaccionRepository.findByUpc(request.getIdempotencyKey())
                    .orElseThrow(() -> e);

            if (tx.getEstado() != EstadoTransaccion.FALLIDA) {
                tx = persistenciaService.marcarFallida(tx.getId(), null,
                        "El proveedor del servicio no se encuentra disponible temporalmente. No se realizó ningún cargo a tu cuenta.");
            }
            return mapear(tx);
        }
    }

    @Override
    public List<TransaccionResponse> historial(String correoAutenticado) {
        Usuario usuario = usuarioRepository.findByCorreo(correoAutenticado)
                .orElseThrow(UsuarioNoEncontradoException::new);

        Map<String, String> leyendas = new HashMap<>();
        try {
            catalogoSnapshotRepository.findFirstByOrderByFechaSincronizacionDesc().ifPresent(s ->
                    s.getProductos().forEach(p -> {
                        if (p.getLegend() != null && !p.getLegend().isBlank()) {
                            leyendas.put(p.getIdServicio() + "-" + p.getIdProducto(), p.getLegend());
                        }
                    }));
        } catch (Exception e) {
            log.warn("No se pudieron cargar las leyendas del catálogo: {}", e.getMessage());
        }

        return transaccionRepository
                .findByCuenta_Cliente_IdOrderByFechaSolicitudDesc(usuario.getCliente().getId())
                .stream()
                .map(this::mapear)
                .peek(r -> r.setLeyenda(leyendas.get(r.getIdServicio() + "-" + r.getIdProducto())))
                .collect(Collectors.toList());
    }

    private TransaccionResponse mapear(Transaccion t) {
        return new TransaccionResponse(
                t.getId(), t.getUpc(), t.getEstado(), t.getMonto(),
                t.getIdTxGestoPago(), t.getNumAutorizacion(), t.getMensajeTexto(), t.getFechaSolicitud(),
                t.getProductoNombre(), t.getServicioNombre(), t.getReferenciaPago(),
                t.getIdServicio(), t.getIdProducto());
    }
}
