package com.proyecto.servicios.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.proyecto.servicios.model.GenericResponse;
import com.proyecto.servicios.repositorys.clientes.UsuarioRepository;
import com.proyecto.servicios.security.JwtAuthFilter;
import com.proyecto.servicios.security.JwtService;
import com.proyecto.servicios.security.KeycloakRealmRoleConverter;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.core.annotation.Order;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.io.IOException;
import java.util.List;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtService jwtService;
    private final UsuarioRepository usuarioRepository;
    private final ObjectMapper objectMapper;
    private final KeycloakRealmRoleConverter keycloakRealmRoleConverter;

    @Bean
    @Order(1)
    public SecurityFilterChain keycloakFilterChain(HttpSecurity http) throws Exception {
        http
            .securityMatcher("/api/**")
            .cors(Customizer.withDefaults())
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(st -> st.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(a -> a.anyRequest().authenticated())
            .oauth2ResourceServer(oauth2 -> oauth2.jwt(jwt ->
                    jwt.jwtAuthenticationConverter(keycloakRealmRoleConverter)))
            .exceptionHandling(e -> e
                .authenticationEntryPoint((req, res, ex) ->
                    escribir(res, 401, "Tu sesión ha expirado. Por favor inicia sesión nuevamente."))
                .accessDeniedHandler((req, res, ex) ->
                    escribir(res, 403, "No cuentas con permisos para realizar esta acción.")));
        return http.build();
    }

    @Bean
    @Order(2)
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .cors(Customizer.withDefaults())
            .csrf(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(e -> e
                .authenticationEntryPoint((req, res, ex) ->
                    escribir(res, 401, "Tu sesión ha expirado. Por favor inicia sesión nuevamente."))
                .accessDeniedHandler((req, res, ex) ->
                    escribir(res, 403, "No cuentas con permisos para realizar esta acción.")))
            .authorizeHttpRequests(a -> a
                .requestMatchers(HttpMethod.POST, "/auth/login", "/auth/verify-otp", "/clientes").permitAll()
                .requestMatchers(HttpMethod.GET, "/clientes/correo-disponible").permitAll()
                .requestMatchers("/catalogos/**").permitAll()
                .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**",
                                 "/actuator/health", "/error").permitAll()
                .requestMatchers("/usuarios/**").hasRole("ADMIN")
                .requestMatchers("/clientes/me/**").authenticated()
                .requestMatchers("/clientes/buscar", "/clientes/baja").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/clientes").hasRole("ADMIN")
                .requestMatchers("/cuentas/me").authenticated()
                .requestMatchers(HttpMethod.POST, "/cuentas").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/cuentas/saldo").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/cuentas").hasRole("ADMIN")
                .requestMatchers("/cuentas/buscar").hasRole("ADMIN")
                .anyRequest().authenticated())
            .addFilterBefore(new JwtAuthFilter(jwtService, usuarioRepository),
                             UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:5173", "http://localhost:5174", "http://localhost:3000", "https://pruebas-pwa-production.up.railway.app"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    private void escribir(HttpServletResponse res, int status, String mensaje) throws IOException {
        res.setStatus(status);
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        res.setCharacterEncoding("UTF-8");
        GenericResponse<Void> cuerpo = GenericResponse.error(status, mensaje);
        objectMapper.writeValue(res.getWriter(), cuerpo);
    }
}
