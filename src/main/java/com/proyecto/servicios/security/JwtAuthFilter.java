package com.proyecto.servicios.security;

import com.proyecto.servicios.repositorys.clientes.UsuarioRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Slf4j
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UsuarioRepository usuarioRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String cabecera = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (cabecera != null && cabecera.startsWith("Bearer ")) {
            try {
                String rawToken = cabecera.substring(7).trim();
                Claims claims = jwtService.validar(rawToken);
                usuarioRepository.findByCorreo(claims.getSubject())
                        .filter(u -> Boolean.TRUE.equals(u.getActivo()))
                        .filter(u -> rawToken.equals(u.getTokenActivo()))
                        .ifPresent(u -> {
                            var authority = new SimpleGrantedAuthority("ROLE_" + u.getRol().name());
                            var auth = new UsernamePasswordAuthenticationToken(
                                    u.getCorreo(), null, List.of(authority));
                            auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                            SecurityContextHolder.getContext().setAuthentication(auth);
                        });
            } catch (JwtException | IllegalArgumentException e) {
                log.warn("Token JWT rechazado: {}", e.getClass().getSimpleName());
            }
        }
        chain.doFilter(request, response);
    }
}
