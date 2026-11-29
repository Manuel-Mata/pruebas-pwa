package com.proyecto.servicios.service.clientes;

import com.proyecto.servicios.entity.clientes.Cliente;
import com.proyecto.servicios.entity.clientes.Usuario;
import com.proyecto.servicios.enums.Rol;
import com.proyecto.servicios.exception.OperacionNoAutorizadaException;
import com.proyecto.servicios.exception.onboarding.ClienteInactivoException;
import com.proyecto.servicios.exception.onboarding.ClienteNoEncontradoException;
import com.proyecto.servicios.exception.onboarding.ContrasenaInvalidaException;
import com.proyecto.servicios.exception.onboarding.CorreoDuplicadoException;
import com.proyecto.servicios.exception.onboarding.UsuarioNoEncontradoException;
import com.proyecto.servicios.exception.onboarding.UsuarioYaExisteException;
import com.proyecto.servicios.model.CambioPasswordRequest;
import com.proyecto.servicios.model.PaginaResponse;
import com.proyecto.servicios.model.UsuarioAgregarRequest;
import com.proyecto.servicios.model.UsuarioBusquedaRequest;
import com.proyecto.servicios.model.UsuarioResponse;
import com.proyecto.servicios.repositorys.clientes.ClienteRepository;
import com.proyecto.servicios.repositorys.clientes.UsuarioRepository;
import com.proyecto.servicios.util.OrdenUtil;
import com.proyecto.servicios.util.PasswordSeguraValidator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class UsuarioService {

    private static final Set<String> CAMPOS_ORDENABLES = Set.of("id", "correo", "activo", "fechaCreacion");

    private final UsuarioRepository usuarioRepository;
    private final ClienteRepository clienteRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public PaginaResponse<UsuarioResponse> buscar(UsuarioBusquedaRequest req) {
        Sort.Direction dir = "DESC".equalsIgnoreCase(req.getDireccion()) ? Sort.Direction.DESC : Sort.Direction.ASC;
        Pageable pageable = PageRequest.of(req.getPagina(), req.getTamano(), Sort.by(dir, req.getOrdenarPor()));
        return buscar(req.getCorreo(), req.getActivo(), req.getClienteId(), pageable);
    }

    @Transactional(readOnly = true)
    public PaginaResponse<UsuarioResponse> buscar(String correo, Boolean activo, Long clienteId, Pageable pageable) {
        OrdenUtil.validar(pageable, CAMPOS_ORDENABLES);
        String texto = (correo == null || correo.isBlank()) ? null : correo.trim();
        Specification<Usuario> spec = Specification.allOf(
                UsuarioSpecification.correoContiene(texto),
                UsuarioSpecification.activo(activo),
                UsuarioSpecification.deCliente(clienteId));
        return PaginaResponse.de(usuarioRepository.findAll(spec, pageable).map(this::aRespuesta));
    }

    @Transactional
    public UsuarioResponse agregar(UsuarioAgregarRequest request) {
        if (!PasswordSeguraValidator.esValida(request.getPassword())) {
            throw new ContrasenaInvalidaException();
        }
        Cliente cliente = clienteRepository.findById(request.getClienteId())
                .orElseThrow(ClienteNoEncontradoException::new);
        if (!Boolean.TRUE.equals(cliente.getActivo())) {
            throw new ClienteInactivoException();
        }
        if (usuarioRepository.findByClienteId(cliente.getId()).isPresent()) {
            throw new UsuarioYaExisteException();
        }
        if (usuarioRepository.existsByCorreo(cliente.getCorreo())) {
            throw new CorreoDuplicadoException();
        }
        Usuario usuario = new Usuario();
        usuario.setCliente(cliente);
        usuario.setCorreo(cliente.getCorreo());
        usuario.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        usuario.setActivo(true);
        usuario.setRol(Rol.USER);
        return aRespuesta(usuarioRepository.save(usuario));
    }

    @Transactional
    public UsuarioResponse cambiarRol(Long usuarioId, Rol nuevoRol, String correoSolicitante) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(UsuarioNoEncontradoException::new);

        // Evita que un admin se quite su propio rol y se deje fuera.
        if (usuario.getCorreo().equalsIgnoreCase(correoSolicitante) && nuevoRol != Rol.ADMIN) {
            throw new OperacionNoAutorizadaException();
        }
        usuario.setRol(nuevoRol);
        return aRespuesta(usuarioRepository.save(usuario));
    }

    @Transactional
    public void cambiarPasswordPropia(String correo, CambioPasswordRequest req) {
        Usuario u = usuarioRepository.findByCorreo(correo.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(UsuarioNoEncontradoException::new);
        if (!passwordEncoder.matches(req.getPasswordActual(), u.getPasswordHash())) {
            throw new ContrasenaInvalidaException();
        }
        if (!PasswordSeguraValidator.esValida(req.getPasswordNueva())) {
            throw new ContrasenaInvalidaException();
        }
        u.setPasswordHash(passwordEncoder.encode(req.getPasswordNueva()));
        usuarioRepository.save(u);
    }

    private UsuarioResponse aRespuesta(Usuario u) {
        return UsuarioResponse.builder()
                .id(u.getId())
                .clienteId(u.getCliente().getId())
                .correo(u.getCorreo())
                .rol(u.getRol())
                .activo(u.getActivo())
                .fechaCreacion(u.getFechaCreacion())
                .fechaActualizacion(u.getFechaActualizacion())
                .build();
    }
}
