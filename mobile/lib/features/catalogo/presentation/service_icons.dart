import 'package:flutter/material.dart';

class ServiceStyle {
  final IconData icon;
  final Color color;
  const ServiceStyle(this.icon, this.color);
}

ServiceStyle estiloServicio(String servicio) {
  final s = servicio.toLowerCase();
  if (s.contains('telcel') || s.contains('movistar') || s.contains('at&t') ||
      s.contains('telefon') || s.contains('celular') || s.contains('recarga')) {
    return const ServiceStyle(Icons.smartphone, Color(0xFF2563EB));
  }
  if (s.contains('cfe') || s.contains('luz') || s.contains('energ')) {
    return const ServiceStyle(Icons.bolt, Color(0xFFF59E0B));
  }
  if (s.contains('agua')) {
    return const ServiceStyle(Icons.water_drop, Color(0xFF0EA5E9));
  }
  if (s.contains('gas')) {
    return const ServiceStyle(Icons.local_fire_department, Color(0xFFEF4444));
  }
  if (s.contains('internet') || s.contains('tv') || s.contains('cable') ||
      s.contains('izzi') || s.contains('totalplay') || s.contains('megacable')) {
    return const ServiceStyle(Icons.wifi, Color(0xFF7C3AED));
  }
  if (s.contains('netflix') || s.contains('spotify') || s.contains('entreten') ||
      s.contains('streaming') || s.contains('xbox') || s.contains('playstation')) {
    return const ServiceStyle(Icons.play_circle_fill, Color(0xFFDB2777));
  }
  if (s.contains('peaje') || s.contains('tag') || s.contains('iave')) {
    return const ServiceStyle(Icons.directions_car, Color(0xFF059669));
  }
  return const ServiceStyle(Icons.receipt_long, Color(0xFF0369A1));
}

/// Categoría legible del servicio (mismos grupos que estiloServicio).
String categoriaServicio(String servicio) {
  final s = servicio.toLowerCase();
  if (s.contains('telcel') || s.contains('movistar') || s.contains('at&t') ||
      s.contains('telefon') || s.contains('celular') || s.contains('recarga')) {
    return 'Recargas';
  }
  if (s.contains('cfe') || s.contains('luz') || s.contains('energ')) {
    return 'Energía';
  }
  if (s.contains('agua')) return 'Agua';
  if (s.contains('gas')) return 'Gas';
  if (s.contains('internet') || s.contains('tv') || s.contains('cable') ||
      s.contains('izzi') || s.contains('totalplay') || s.contains('megacable')) {
    return 'Internet y TV';
  }
  if (s.contains('netflix') || s.contains('spotify') || s.contains('entreten') ||
      s.contains('streaming') || s.contains('xbox') || s.contains('playstation')) {
    return 'Entretenimiento';
  }
  if (s.contains('peaje') || s.contains('tag') || s.contains('iave')) {
    return 'Telepeaje';
  }
  return 'Otros';
}
