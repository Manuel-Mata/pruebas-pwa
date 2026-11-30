package com.proyecto.servicios.client;

import com.proyecto.servicios.model.externo.BrevoEmailRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

@FeignClient(name = "brevoClient", url = "${brevo.url}")
public interface BrevoClient {

    @PostMapping("/v3/smtp/email")
    void enviarCorreo(@RequestHeader("api-key") String apiKey, @RequestBody BrevoEmailRequest request);
}
