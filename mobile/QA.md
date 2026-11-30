# QA — App Móvil GestoPago (`mobile/`)

## Entorno de pruebas verificado

- **Dispositivo físico:** Android (`R3CN20RHKNL` — Samsung Galaxy S20) conectado vía USB.
- **Puente de red ADB:** `adb reverse tcp:8081 tcp:8081` activo (`UsbFfs tcp:8081 tcp:8081`).
- **Backend Spring Boot:** Activo en `http://localhost:8081` (por defecto configurado con SMTP Gmail en `application.properties` + `application-local.properties` para OTP a correos reales; para pruebas locales con Mailpit sobrescribir con `MAIL_HOST=localhost`, `MAIL_PORT=1025`, `MAIL_SMTP_AUTH=false`, `MAIL_STARTTLS=false`).
- **Servicios Docker activos:**
  - `keycloak-pwa` (`localhost:8080`)
  - `mailpit-pwa` (`localhost:1025` SMTP / `http://localhost:8025` Web UI)
- **APK compilado e instalado:** `mobile/build/app/outputs/flutter-apk/app-debug.apk` (`Performing Streamed Install -> Success`).

---

## Verificaciones ejecutadas (API, Análisis y Compilación)

- [x] `flutter analyze` en `mobile/` ejecutado sin errores ni advertencias (`No issues found!`).
- [x] `flutter build apk --debug` ejecutado exitosamente (`app-debug.apk` generado e instalado vía `adb install -r`).
- [x] **Fix de Postali verificado:** `POST /catalogos/codigo-postal` con `{"cp":"06700"}` devuelve `HTTP 200` con `estado: "Ciudad de México"`, `municipio: "Cuauhtémoc"` y `colonias: ["Roma Norte"]`.
- [x] **Catálogos públicos verificados:**
  - `GET /catalogos/ocupaciones` (`HTTP 200`, 6 ocupaciones).
  - `GET /catalogos/puestos` (`HTTP 200`, 6 puestos).
  - `GET /catalogos/rangos-salariales` (`HTTP 200`, 6 rangos).
  - `GET /catalogos/productos` (`HTTP 200`, catálogo completo).
- [x] **Login + OTP en servidor verificado:** `POST /auth/login` con `otro45@test.com` devuelve `HTTP 200` y deposita el código de 6 dígitos en Mailpit (`http://localhost:8025/`).

---

## Checklist de pruebas en dispositivo físico (Samsung Galaxy S20)

- [ ] **Login + OTP:** Abrir app -> ingresar `otro45@test.com` / `Password123!` -> consultar código en `http://localhost:8025/` -> ingresar 6 dígitos -> entra a `HomeShell` (Catálogo).
- [ ] **Biometría con huella:** En el modal tras iniciar sesión con OTP o desde tab **Mi Perfil**, activar *"Inicio de sesión con huella"* -> cerrar sesión o reabrir app -> pulsar *"Iniciar sesión con huella"* o *"Entrar con huella"* -> solicita huella digital (con tema `Theme.AppCompat`) e ingresa sin pedir contraseña.
- [ ] **Catálogo:** Lista de productos con íconos por servicio, buscador con botón de limpiar texto y *pull-to-refresh*.
- [ ] **Comprar (con GestoPago caído):** Seleccionar un producto -> elegir cuenta de cargo -> ingresar teléfono (10 dígitos) o referencia válida -> validar saldo -> presionar *"Pagar ahora"* -> **mantiene la sesión activa (sin cerrar sesión ni mandar a login)** y muestra tarjeta *"No se pudo realizar la venta"* con ticket (`Código de rastreo`, motivo amigable, referencia, monto).
- [ ] **Historial y Ticket:** Ir a tab **Historial** -> confirmar que aparece la compra recién ejecutada con badge de estado -> tocar la tarjeta para abrir el comprobante en modal inferior.
- [ ] **Perfil y Cambio de contraseña:** Ir a tab **Mi Perfil** -> confirmar datos del titular, domicilio y cuentas reales -> probar *"Cambiar mi contraseña"* validando checklist de seguridad.
- [ ] **Registro de nuevo cliente:** En **Login**, tocar *"¿No tienes cuenta? Regístrate"* -> probar carga de catálogos -> ingresar CP `06700` -> confirmar autocompletado de estado/municipio y dropdown de colonias (Postali) -> completar validaciones -> botón *"Registrarme"* habilitado solo cuando todo es válido -> regresa a Login con correo precargado y aviso de cuenta creada.
- [ ] **Sesión única / 401:** Iniciar sesión con el mismo usuario en la web (`http://localhost:5173/login`) -> realizar una acción en el teléfono -> el interceptor detecta `401` y regresa a Login con el aviso *"Tu sesión terminó o se inició en otro dispositivo"*.
