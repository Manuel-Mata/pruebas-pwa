package com.proyecto.servicios.service.clientes;

import com.proyecto.servicios.client.BrevoClient;
import com.proyecto.servicios.exception.catalogos.ServicioNoDisponibleException;
import com.proyecto.servicios.model.externo.BrevoEmailRequest;
import freemarker.template.Configuration;
import freemarker.template.Template;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.ui.freemarker.FreeMarkerTemplateUtils;

import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final BrevoClient brevoClient;
    private final Configuration freemarkerConfig;

    @Value("${otp.expiracion-minutos}")
    private int expiracionMinutos;

    @Value("${brevo.api-key:}")
    private String brevoApiKey;

    @Value("${brevo.remitente-email:}")
    private String remitenteEmail;

    public void enviarOtp(String destinatario, String codigo) {
        if (brevoApiKey.isBlank() || remitenteEmail.isBlank()) {
            log.error("Brevo no esta configurado: falta BREVO_API_KEY o BREVO_SENDER_EMAIL.");
            throw new ServicioNoDisponibleException(
                    "El envio de correos aun no tiene configurada la cuenta remitente del servidor.");
        }

        try {
            Template template = freemarkerConfig.getTemplate("otp-email.ftlh");
            String html = FreeMarkerTemplateUtils.processTemplateIntoString(template,
                    Map.of("codigo", codigo, "expiracionMinutos", expiracionMinutos));

            BrevoEmailRequest request = new BrevoEmailRequest(
                    new BrevoEmailRequest.Remitente("GestoPago", remitenteEmail),
                    List.of(new BrevoEmailRequest.Destinatario(destinatario)),
                    "Tu codigo de verificacion . GestoPago",
                    html
            );

            brevoClient.enviarCorreo(brevoApiKey, request);
            log.info("OTP enviado via Brevo a: {}", destinatario);
        } catch (ServicioNoDisponibleException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error al enviar OTP a {} via Brevo: {}", destinatario, e.getMessage(), e);
            throw new ServicioNoDisponibleException(
                    "No pudimos enviar el codigo de verificacion a tu correo en este momento. Verifica tu direccion o intenta mas tarde.");
        }
    }
}
