import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Se incrementa cada vez que el backend responde 401 (sesión terminada).
final sesionExpiradaSignal = StateProvider<int>((ref) => 0);
