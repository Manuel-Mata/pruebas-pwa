package com.proyecto.servicios.service.clientes;

import com.proyecto.servicios.exception.catalogos.ServicioNoDisponibleException;
import freemarker.template.Configuration;
import freemarker.template.Template;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.ui.freemarker.FreeMarkerTemplateUtils;

import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;
    private final Configuration freemarkerConfig;

    @Value("${otp.remitente}")
    private String remitente;

    @Value("${otp.expiracion-minutos}")
    private int expiracionMinutos;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    public void enviarOtp(String destinatario, String codigo) {
        if ("smtp.gmail.com".equalsIgnoreCase(mailHost)
                && (mailUsername.isBlank() || mailPassword.isBlank())) {
            log.error("SMTP Gmail configurado pero faltan MAIL_USERNAME o MAIL_PASSWORD en application-local.properties o variables de entorno.");
            throw new ServicioNoDisponibleException(
                    "El envío de correos aún no tiene configurada la cuenta remitente del servidor.");
        }

        try {
            Template template = freemarkerConfig.getTemplate("otp-email.ftlh");
            String html = FreeMarkerTemplateUtils.processTemplateIntoString(template,
                    Map.of("codigo", codigo, "expiracionMinutos", expiracionMinutos));

            MimeMessage mensaje = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mensaje, true, "UTF-8");
            String remitenteEfectivo = !mailUsername.isBlank() ? mailUsername : remitente;
            helper.setFrom(remitenteEfectivo, "GestoPago");
            helper.setTo(destinatario);
            helper.setSubject("Tu código de verificación · GestoPago");
            helper.setText(html, true);

            mailSender.send(mensaje);
            log.info("OTP enviado por SMTP ({}) a: {}", mailHost, destinatario);
        } catch (ServicioNoDisponibleException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error al enviar OTP a {} vía {}: {}", destinatario, mailHost, e.getMessage(), e);
            throw new ServicioNoDisponibleException(
                    "No pudimos enviar el código de verificación a tu correo en este momento. Verifica tu dirección o intenta más tarde.");
        }
    }
}
