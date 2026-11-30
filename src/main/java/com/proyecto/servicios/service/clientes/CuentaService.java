package com.proyecto.servicios.service.clientes;

import com.proyecto.servicios.entity.clientes.Cliente;
import com.proyecto.servicios.entity.clientes.Cuenta;
import com.proyecto.servicios.entity.clientes.Usuario;
import com.proyecto.servicios.enums.EstatusCuenta;
import com.proyecto.servicios.exception.onboarding.ClienteInactivoException;
import com.proyecto.servicios.exception.onboarding.ClienteNoEncontradoException;
import com.proyecto.servicios.exception.onboarding.CuentaNoEncontradaException;
import com.proyecto.servicios.exception.onboarding.ErrorValidacionException;
import com.proyecto.servicios.exception.onboarding.UsuarioNoEncontradoException;
import com.proyecto.servicios.model.CuentaBusquedaRequest;
import com.proyecto.servicios.model.CuentaCreacionRequest;
import com.proyecto.servicios.model.CuentaEstatusRequest;
import com.proyecto.servicios.model.CuentaResponse;
import com.proyecto.servicios.model.SaldoResponse;
import com.proyecto.servicios.repositorys.clientes.ClienteRepository;
import com.proyecto.servicios.repositorys.clientes.CuentaRepository;
import com.proyecto.servicios.repositorys.clientes.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;

@Slf4j
@Service
@RequiredArgsConstructor
public class CuentaService {

    private final CuentaRepository cuentaRepository;
    private final ClienteRepository clienteRepository;
    private final UsuarioRepository usuarioRepository;

    @Value("${onboarding.cuenta.saldo-inicial:0.00}")
    private BigDecimal saldoInicialPorDefecto;

    @Transactional(readOnly = true)
    public List<CuentaResponse> misCuentas(String correo) {
        Usuario u = usuarioRepository.findByCorreo(correo.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(UsuarioNoEncontradoException::new);
        return buscar(u.getCliente().getId(), null);
    }

    @Transactional(readOnly = true)
    public CuentaResponse obtener(String numeroCuenta) {
        return aRespuesta(obtenerEntidad(numeroCuenta));
    }

    @Transactional(readOnly = true)
    public SaldoResponse consultarSaldo(String numeroCuenta) {
        Cuenta cuenta = obtenerEntidad(numeroCuenta);
        return new SaldoResponse(cuenta.getNumeroCuenta(), cuenta.getSaldo());
    }

    @Transactional(readOnly = true)
    public List<CuentaResponse> buscar(CuentaBusquedaRequest req) {
        if (req.getNumeroCuenta() != null && !req.getNumeroCuenta().isBlank()) {
            return List.of(obtener(req.getNumeroCuenta().trim()));
        }
        if (req.getClienteId() != null) {
            if (!clienteRepository.existsById(req.getClienteId())) throw new ClienteNoEncontradoException();
            List<Cuenta> cuentas = (req.getEstatus() != null)
                    ? cuentaRepository.findByClienteIdAndEstatus(req.getClienteId(), req.getEstatus())
                    : cuentaRepository.findByClienteId(req.getClienteId());
            return cuentas.stream().map(this::aRespuesta).toList();
        }
        if (req.getEstatus() != null) {
            return cuentaRepository.findByEstatus(req.getEstatus()).stream().map(this::aRespuesta).toList();
        }
        return cuentaRepository.findAll().stream().map(this::aRespuesta).toList();
    }

    @Transactional(readOnly = true)
    public List<CuentaResponse> buscar(Long clienteId, EstatusCuenta estatus) {
        List<Cuenta> cuentas;
        if (clienteId != null) {
            if (!clienteRepository.existsById(clienteId)) throw new ClienteNoEncontradoException();
            cuentas = (estatus != null)
                    ? cuentaRepository.findByClienteIdAndEstatus(clienteId, estatus)
                    : cuentaRepository.findByClienteId(clienteId);
        } else if (estatus != null) {
            cuentas = cuentaRepository.findByEstatus(estatus);
        } else {
            throw new ErrorValidacionException("Debe indicar clienteId o estatus.");
        }
        return cuentas.stream().map(this::aRespuesta).toList();
    }

    @Transactional
    public CuentaResponse crear(CuentaCreacionRequest request) {
        Cliente cliente = clienteRepository.findById(request.getClienteId())
                .orElseThrow(ClienteNoEncontradoException::new);
        if (!cliente.getActivo()) throw new ClienteInactivoException();

        Cuenta cuenta = new Cuenta();
        cuenta.setCliente(cliente);
        cuenta.setNumeroCuenta(cuentaRepository.generarNumeroCuenta());
        cuenta.setSaldo(saldoInicialPorDefecto);
        cuenta.setEstatus(EstatusCuenta.ACTIVA);
        return aRespuesta(cuentaRepository.save(cuenta));
    }

    @Transactional
    public CuentaResponse actualizarEstatus(CuentaEstatusRequest req) {
        return actualizarEstatus(req.getNumeroCuenta(), req.getEstatus());
    }

    @Transactional
    public CuentaResponse actualizarEstatus(String numeroCuenta, EstatusCuenta nuevo) {
        Cuenta cuenta = obtenerEntidad(numeroCuenta);
        if (nuevo == EstatusCuenta.ACTIVA && !cuenta.getCliente().getActivo()) {
            throw new ClienteInactivoException();
        }
        cuenta.setEstatus(nuevo);
        return aRespuesta(cuenta);
    }

    @Transactional
    public CuentaResponse asignarSaldo(String numeroCuenta, BigDecimal saldo) {
        Cuenta cuenta = obtenerEntidad(numeroCuenta);
        cuenta.setSaldo(saldo);
        return aRespuesta(cuentaRepository.save(cuenta));
    }

    private Cuenta obtenerEntidad(String numeroCuenta) {
        return cuentaRepository.findByNumeroCuenta(numeroCuenta)
                .orElseThrow(CuentaNoEncontradaException::new);
    }

    private CuentaResponse aRespuesta(Cuenta c) {
        return CuentaResponse.builder()
                .id(c.getId())
                .numeroCuenta(c.getNumeroCuenta())
                .saldo(c.getSaldo())
                .estatus(c.getEstatus())
                .fechaApertura(c.getFechaApertura())
                .clienteId(c.getCliente().getId())
                .build();
    }
}
