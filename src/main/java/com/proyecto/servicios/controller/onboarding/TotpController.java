package com.proyecto.servicios.controller.onboarding;

import com.proyecto.servicios.model.GenericResponse;
import com.proyecto.servicios.model.TotpCodigoRequest;
import com.proyecto.servicios.model.TotpSetupResponse;
import com.proyecto.servicios.service.clientes.TotpCuentaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Gestión de Google Authenticator (TOTP) del usuario autenticado. */
@RestController
@RequestMapping("/auth/totp")
@RequiredArgsConstructor
public class TotpController {

    private final TotpCuentaService totpCuentaService;

    @GetMapping("/estado")
    public ResponseEntity<GenericResponse<Map<String, Boolean>>> estado(Authentication authentication) {
        boolean habilitado = totpCuentaService.estaHabilitado(authentication.getName());
        return ResponseEntity.ok(GenericResponse.exito("Estado de Google Authenticator.",
                Map.of("habilitado", habilitado)));
    }

    @PostMapping("/setup")
    public ResponseEntity<GenericResponse<TotpSetupResponse>> setup(Authentication authentication) {
        TotpSetupResponse data = totpCuentaService.iniciarConfiguracion(authentication.getName());
        return ResponseEntity.ok(GenericResponse.exito("Escanea el QR con Google Authenticator.", data));
    }

    @PostMapping("/enable")
    public ResponseEntity<GenericResponse<Void>> enable(Authentication authentication,
                                                        @Valid @RequestBody TotpCodigoRequest request) {
        totpCuentaService.habilitar(authentication.getName(), request.getCodigo());
        return ResponseEntity.ok(GenericResponse.exito("Google Authenticator activado."));
    }

    @PostMapping("/disable")
    public ResponseEntity<GenericResponse<Void>> disable(Authentication authentication,
                                                         @Valid @RequestBody TotpCodigoRequest request) {
        totpCuentaService.deshabilitar(authentication.getName(), request.getCodigo());
        return ResponseEntity.ok(GenericResponse.exito("Google Authenticator desactivado."));
    }
}
