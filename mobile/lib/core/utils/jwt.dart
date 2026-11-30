import 'dart:convert';

Map<String, dynamic>? decodeJwt(String token) {
  try {
    final parts = token.split('.');
    if (parts.length != 3) return null;
    final payload = utf8.decode(base64Url.decode(base64Url.normalize(parts[1])));
    return jsonDecode(payload) as Map<String, dynamic>;
  } catch (_) {
    return null;
  }
}

bool jwtVigente(String token) {
  final p = decodeJwt(token);
  if (p == null || p['exp'] == null) return false;
  final expMs = (p['exp'] as int) * 1000;
  return DateTime.now().millisecondsSinceEpoch < expMs;
}
