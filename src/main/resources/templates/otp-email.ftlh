<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Código de verificación</title>
</head>
<body style="font-family: Arial, sans-serif; background:#f4f4f4; padding:20px;">
  <div style="max-width:480px; margin:auto; background:#fff; border-radius:8px; padding:32px;">
    <h2 style="color:#1a1a2e; margin-bottom:8px;">Código de verificación</h2>
    <p style="color:#555;">Ingresa el siguiente código para completar tu inicio de sesión.</p>
    <div style="text-align:center; margin:32px 0;">
      <span style="font-size:40px; font-weight:bold; letter-spacing:12px; color:#0a3d62;">
        ${codigo}
      </span>
    </div>
    <p style="color:#888; font-size:13px;">
      Este código es válido por <strong>${expiracionMinutos} minutos</strong>.<br>
      Si no fuiste tú, ignora este correo.
    </p>
  </div>
</body>
</html>
