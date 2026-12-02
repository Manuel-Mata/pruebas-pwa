package com.proyecto.servicios.service.compras;

import com.proyecto.servicios.entity.transacciones.Transaccion;
import com.proyecto.servicios.enums.EstadoTransaccion;
import com.proyecto.servicios.exception.AutenticacionGestoPagoException;
import com.proyecto.servicios.model.transaccion.TransaccionResponse;
import com.proyecto.servicios.model.transaccion.TransaccionSolicitudRequest;
import com.proyecto.servicios.repositorys.clientes.UsuarioRepository;
import com.proyecto.servicios.repositorys.transacciones.TransaccionRepository;
import com.proyecto.servicios.service.transacciones.TransaccionPersistenciaService;
import com.proyecto.servicios.service.transacciones.TransaccionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CompraServiceImplTest {

    @Mock
    private TransaccionService transaccionService;
    @Mock
    private TransaccionPersistenciaService persistenciaService;
    @Mock
    private TransaccionRepository transaccionRepository;
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private com.proyecto.servicios.repositorys.mongo.CatalogoSnapshotRepository catalogoSnapshotRepository;
    @Mock
    private com.proyecto.servicios.service.clientes.EmailService emailService;

    private CompraServiceImpl compraService;

    @BeforeEach
    void setUp() {
        compraService = new CompraServiceImpl(
                transaccionService, persistenciaService, transaccionRepository, usuarioRepository,
                catalogoSnapshotRepository, emailService);
    }

    @Test
    void comprarRegistraFallidaYNoPropaga401CuandoFaltaTokenDeGestoPago() {
        TransaccionSolicitudRequest req = new TransaccionSolicitudRequest();
        req.setCuentaId(1L);
        req.setIdServicio(133);
        req.setIdProducto(582);
        req.setReferenciaPago("5551234567");
        req.setIdempotencyKey("upc-auth-401");

        Transaccion pendiente = Transaccion.builder()
                .id(7L)
                .upc("upc-auth-401")
                .estado(EstadoTransaccion.PENDIENTE)
                .monto(new BigDecimal("50.00"))
                .build();

        Transaccion fallida = Transaccion.builder()
                .id(7L)
                .upc("upc-auth-401")
                .estado(EstadoTransaccion.FALLIDA)
                .monto(new BigDecimal("50.00"))
                .mensajeTexto("El proveedor del servicio no se encuentra disponible temporalmente. No se realizó ningún cargo a tu cuenta.")
                .build();

        when(transaccionService.procesar(req, "user@test.com"))
                .thenThrow(new AutenticacionGestoPagoException("Sin token activo"));
        when(transaccionRepository.findByUpc("upc-auth-401"))
                .thenReturn(Optional.of(pendiente));
        when(persistenciaService.marcarFallida(eq(7L), eq(null), anyString()))
                .thenReturn(fallida);

        TransaccionResponse resp = compraService.comprar(req, "user@test.com");

        assertEquals(EstadoTransaccion.FALLIDA, resp.getEstado());
        assertEquals("upc-auth-401", resp.getUpc());
    }
}
