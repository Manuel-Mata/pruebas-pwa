package com.proyecto.servicios.service.clientes;

import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.ByteArrayOutputStream;
import java.net.URLEncoder;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;

/**
 * TOTP (RFC 6238) compatible con Google Authenticator: SHA-1, 6 dígitos, periodo de 30 s.
 * Implementación propia para no depender de librerías externas.
 */
@Service
public class TotpService {

    private static final String ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    private static final int PASO_SEGUNDOS = 30;
    private static final String EMISOR = "GestoPago";

    private final SecureRandom random = new SecureRandom();

    public String generarSecreto() {
        byte[] bytes = new byte[20];
        random.nextBytes(bytes);
        return codificarBase32(bytes);
    }

    /** URI que se codifica en el QR (formato otpauth de Google Authenticator). */
    public String construirUri(String correo, String secreto) {
        return "otpauth://totp/" + enc(EMISOR) + ":" + enc(correo)
                + "?secret=" + secreto
                + "&issuer=" + enc(EMISOR)
                + "&algorithm=SHA1&digits=6&period=" + PASO_SEGUNDOS;
    }

    /** Acepta el código actual y el de la ventana anterior/siguiente (tolerancia de reloj). */
    public boolean verificar(String secreto, String codigo) {
        if (secreto == null || secreto.isBlank() || codigo == null || !codigo.matches("\\d{6}")) {
            return false;
        }
        byte[] clave = decodificarBase32(secreto);
        long contador = Instant.now().getEpochSecond() / PASO_SEGUNDOS;
        boolean valido = false;
        for (long delta = -1; delta <= 1; delta++) {
            String esperado = generarCodigo(clave, contador + delta);
            if (MessageDigest.isEqual(esperado.getBytes(StandardCharsets.UTF_8),
                    codigo.getBytes(StandardCharsets.UTF_8))) {
                valido = true;
            }
        }
        return valido;
    }

    private String generarCodigo(byte[] clave, long contador) {
        try {
            byte[] mensaje = ByteBuffer.allocate(8).putLong(contador).array();
            Mac mac = Mac.getInstance("HmacSHA1");
            mac.init(new SecretKeySpec(clave, "HmacSHA1"));
            byte[] hash = mac.doFinal(mensaje);
            int offset = hash[hash.length - 1] & 0x0F;
            int binario = ((hash[offset] & 0x7F) << 24)
                    | ((hash[offset + 1] & 0xFF) << 16)
                    | ((hash[offset + 2] & 0xFF) << 8)
                    | (hash[offset + 3] & 0xFF);
            return String.format("%06d", binario % 1_000_000);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("No fue posible calcular el código TOTP", e);
        }
    }

    private static String codificarBase32(byte[] datos) {
        StringBuilder sb = new StringBuilder();
        int buffer = 0;
        int bits = 0;
        for (byte b : datos) {
            buffer = (buffer << 8) | (b & 0xFF);
            bits += 8;
            while (bits >= 5) {
                sb.append(ALFABETO.charAt((buffer >> (bits - 5)) & 31));
                bits -= 5;
            }
            buffer &= (1 << bits) - 1;
        }
        if (bits > 0) {
            sb.append(ALFABETO.charAt((buffer << (5 - bits)) & 31));
        }
        return sb.toString();
    }

    private static byte[] decodificarBase32(String texto) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        int buffer = 0;
        int bits = 0;
        for (char ch : texto.trim().toUpperCase().toCharArray()) {
            int valor = ALFABETO.indexOf(ch);
            if (valor < 0) {
                continue;
            }
            buffer = (buffer << 5) | valor;
            bits += 5;
            if (bits >= 8) {
                out.write((buffer >> (bits - 8)) & 0xFF);
                bits -= 8;
                buffer &= (1 << bits) - 1;
            }
        }
        return out.toByteArray();
    }

    private static String enc(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8).replace("+", "%20");
    }
}
