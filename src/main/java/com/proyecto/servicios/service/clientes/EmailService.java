package com.proyecto.servicios.service.clientes;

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

    public void enviarOtp(String destinatario, String codigo) {
        try {
            Template template = freemarkerConfig.getTemplate("otp-email.ftlh");
            String html = FreeMarkerTemplateUtils.processTemplateIntoString(template,
                    Map.of("codigo", codigo, "expiracionMinutos", expiracionMinutos));

            MimeMessage mensaje = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mensaje, true, "UTF-8");
            helper.setFrom(remitente);
            helper.setTo(destinatario);
            helper.setSubject("Tu código de verificación");
            helper.setText(html, true);

            mailSender.send(mensaje);
            log.info("OTP enviado a: {}", destinatario);
        } catch (Exception e) {
            log.error("Error al enviar OTP a {}: {}", destinatario, e.getMessage());
            // No lanzamos excepción al usuario — el login igual debe fallar con gracia
            throw new RuntimeException("No se pudo enviar el correo de verificación.");
        }
    }
}
