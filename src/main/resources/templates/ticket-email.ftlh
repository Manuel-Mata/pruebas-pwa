<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Comprobante GestoPago</title>
</head>
<body style="font-family: Arial, sans-serif; background:#f1f6fc; padding:20px;">
  <div style="max-width:520px; margin:auto; background:#ffffff; border-radius:14px; overflow:hidden;">
    <div style="background:#2563eb; padding:22px 28px; color:#ffffff;">
      <div style="font-size:12px; letter-spacing:2px; opacity:.85;">GESTOPAGO</div>
      <div style="font-size:22px; font-weight:bold; margin-top:4px;">
        <#if exitosa>Pago confirmado<#else>Operación no completada</#if>
      </div>
    </div>
    <div style="padding:26px 28px;">
      <div style="text-align:center; background:#dbeafe; border-radius:12px; padding:16px; margin-bottom:20px;">
        <div style="font-size:12px; color:#5b6b82;">Importe</div>
        <div style="font-size:30px; font-weight:bold; color:#1d4ed8;">$${monto} MXN</div>
      </div>
      <table style="width:100%; border-collapse:collapse; font-size:14px; color:#141c2b;">
        <tr><td style="padding:6px 0; color:#5b6b82;">Servicio</td><td style="padding:6px 0; text-align:right;"><strong>${servicio}</strong></td></tr>
        <tr><td style="padding:6px 0; color:#5b6b82;">Producto</td><td style="padding:6px 0; text-align:right;"><strong>${producto}</strong></td></tr>
        <tr><td style="padding:6px 0; color:#5b6b82;">Referencia</td><td style="padding:6px 0; text-align:right;"><strong>${referencia}</strong></td></tr>
        <tr><td style="padding:6px 0; color:#5b6b82;">Fecha</td><td style="padding:6px 0; text-align:right;"><strong>${fecha}</strong></td></tr>
        <tr><td style="padding:6px 0; color:#5b6b82;">Folio</td><td style="padding:6px 0; text-align:right;"><strong>#${folio}</strong></td></tr>
        <#if autorizacion?has_content>
        <tr><td style="padding:6px 0; color:#5b6b82;">Autorización</td><td style="padding:6px 0; text-align:right;"><strong>${autorizacion}</strong></td></tr>
        </#if>
        <tr><td style="padding:6px 0; color:#5b6b82;">Clave de operación</td><td style="padding:6px 0; text-align:right; font-size:12px;">${upc}</td></tr>
      </table>
      <#if !exitosa && mensaje?has_content>
      <div style="margin-top:16px; background:#fee2e2; color:#991b1b; border-radius:10px; padding:12px; font-size:13px;">${mensaje}</div>
      </#if>
      <#if leyenda?has_content>
      <div style="margin-top:18px; background:#f6f9fd; border:1px solid #d7e1ee; border-radius:10px; padding:12px; font-size:12.5px; color:#141c2b;">${leyenda}</div>
      </#if>
      <div style="margin-top:18px; font-size:12px; color:#5b6b82; line-height:1.45;">
        Este comprobante es constancia válida de tu pago. El folio es único e irrepetible y queda registrado en tu historial.
      </div>
    </div>
  </div>
</body>
</html>
