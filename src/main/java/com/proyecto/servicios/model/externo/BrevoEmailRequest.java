package com.proyecto.servicios.model.externo;

import java.util.List;

public record BrevoEmailRequest(
        Remitente sender,
        List<Destinatario> to,
        String subject,
        String htmlContent
) {
    public record Remitente(String name, String email) {}
    public record Destinatario(String email) {}
}
