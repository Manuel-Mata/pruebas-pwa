package com.proyecto.servicios.controller.onboarding;

import com.proyecto.servicios.model.CodigoPostalRequest;
import com.proyecto.servicios.model.GenericResponse;
import com.proyecto.servicios.model.OpcionCatalogo;
import com.proyecto.servicios.model.RangoSalarialResponse;
import com.proyecto.servicios.model.externo.CodigoPostalResponse;
import com.proyecto.servicios.repositorys.catalogos.OcupacionRepository;
import com.proyecto.servicios.repositorys.catalogos.PuestoRepository;
import com.proyecto.servicios.repositorys.catalogos.RangoSalarialRepository;
import com.proyecto.servicios.service.catalogos.CodigoPostalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/catalogos")
@RequiredArgsConstructor
public class CatalogoController {

    private final CodigoPostalService codigoPostalService;
    private final OcupacionRepository ocupacionRepository;
    private final PuestoRepository puestoRepository;
    private final RangoSalarialRepository rangoSalarialRepository;

    @PostMapping("/codigo-postal")
    public ResponseEntity<GenericResponse<CodigoPostalResponse>> consultarCodigoPostal(
            @Valid @RequestBody CodigoPostalRequest request) {
        CodigoPostalResponse respuesta = codigoPostalService.consultar(request.getCp());
        return ResponseEntity.ok(GenericResponse.exito("Código postal consultado exitosamente.", respuesta));
    }

    @GetMapping("/ocupaciones")
    public ResponseEntity<GenericResponse<List<OpcionCatalogo>>> ocupaciones() {
        List<OpcionCatalogo> lista = ocupacionRepository.findByActivoTrue().stream()
                .map(o -> new OpcionCatalogo(o.getId(), o.getNombre()))
                .toList();
        return ResponseEntity.ok(GenericResponse.exito("Ocupaciones obtenidas.", lista));
    }

    @GetMapping("/puestos")
    public ResponseEntity<GenericResponse<List<OpcionCatalogo>>> puestos() {
        List<OpcionCatalogo> lista = puestoRepository.findByActivoTrue().stream()
                .map(p -> new OpcionCatalogo(p.getId(), p.getNombre()))
                .toList();
        return ResponseEntity.ok(GenericResponse.exito("Puestos obtenidos.", lista));
    }

    @GetMapping("/rangos-salariales")
    public ResponseEntity<GenericResponse<List<RangoSalarialResponse>>> rangosSalariales() {
        List<RangoSalarialResponse> lista = rangoSalarialRepository.findByActivoTrue().stream()
                .map(r -> new RangoSalarialResponse(r.getId(), r.getEtiqueta(), r.getMontoMin(), r.getMontoMax()))
                .toList();
        return ResponseEntity.ok(GenericResponse.exito("Rangos salariales obtenidos.", lista));
    }
}
