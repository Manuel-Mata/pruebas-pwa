package com.proyecto.servicios.service.clientes;

import com.proyecto.servicios.client.BrevoClient;
import com.proyecto.servicios.exception.catalogos.ServicioNoDisponibleException;
import com.proyecto.servicios.model.externo.BrevoEmailRequest;
import com.proyecto.servicios.model.transaccion.TransaccionResponse;
import freemarker.template.Configuration;
import freemarker.template.Template;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.ui.freemarker.FreeMarkerTemplateUtils;

import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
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

    /**
     * Envía el comprobante de la operación al correo del cliente.
     * Nunca lanza excepción: devuelve true si Brevo aceptó el envío, false en otro caso.
     */
    public boolean enviarTicket(String destinatario, TransaccionResponse tx) {
        if (brevoApiKey.isBlank() || remitenteEmail.isBlank()) {
            log.warn("Brevo no configurado: no se envía el ticket de la transacción {}.", tx.getId());
            return false;
        }
        try {
            boolean exitosa = tx.getEstado() != null && "EXITOSA".equals(tx.getEstado().name());
            Map<String, Object> datos = new HashMap<>();
            datos.put("exitosa", exitosa);
            datos.put("folio", String.valueOf(tx.getId()));
            datos.put("upc", tx.getUpc() == null ? "" : tx.getUpc());
            datos.put("monto", tx.getMonto() == null ? "0.00" : tx.getMonto().setScale(2, java.math.RoundingMode.HALF_UP).toPlainString());
            datos.put("servicio", tx.getServicioNombre() == null ? "" : tx.getServicioNombre());
            datos.put("producto", tx.getProductoNombre() == null ? "" : tx.getProductoNombre());
            datos.put("referencia", tx.getReferenciaPago() == null ? "" : tx.getReferenciaPago());
            datos.put("autorizacion", tx.getNumAutorizacion() == null ? "" : tx.getNumAutorizacion());
            datos.put("mensaje", tx.getMensaje() == null ? "" : tx.getMensaje());
            datos.put("leyenda", tx.getLeyenda() == null ? "" : tx.getLeyenda());
            datos.put("fecha", tx.getFechaSolicitud() == null ? ""
                    : tx.getFechaSolicitud().atZone(ZoneOffset.UTC)
                            .withZoneSameInstant(ZoneId.of("America/Mexico_City"))
                            .format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")));

            Template template = freemarkerConfig.getTemplate("ticket-email.ftlh");
            String html = FreeMarkerTemplateUtils.processTemplateIntoString(template, datos);

            String asunto = (exitosa ? "Comprobante de tu pago" : "Operación no completada")
                    + " #" + tx.getId() + " . GestoPago";
            BrevoEmailRequest request = new BrevoEmailRequest(
                    new BrevoEmailRequest.Remitente("GestoPago", remitenteEmail),
                    List.of(new BrevoEmailRequest.Destinatario(destinatario)),
                    asunto,
                    html
            );
            brevoClient.enviarCorreo(brevoApiKey, request);
            log.info("Ticket #{} enviado via Brevo a: {}", tx.getId(), destinatario);
            return true;
        } catch (Exception e) {
            log.error("Error al enviar ticket #{} a {}: {}", tx.getId(), destinatario, e.getMessage());
            return false;
        }
    }
}
