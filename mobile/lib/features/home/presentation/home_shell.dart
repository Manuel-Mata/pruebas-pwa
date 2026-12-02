import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/theme/app_theme.dart';
import '../../auth/presentation/auth_controller.dart';
import '../../catalogo/presentation/catalogo_page.dart';
import '../../compras/presentation/historial_page.dart';
import '../../perfil/presentation/perfil_page.dart';
import 'inicio_page.dart';

class HomeShell extends ConsumerStatefulWidget {
  const HomeShell({super.key});
  @override
  ConsumerState<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends ConsumerState<HomeShell> {
  int _tab = 0;
  final _titulos = const ['Inicio', 'Catálogo', 'Historial', 'Mi Perfil'];
  bool _promptMostrado = false;

  @override
  void initState() {
    super.initState();
    Future.microtask(_ofrecerHuellaSiAplica);
  }

  Future<void> _ofrecerHuellaSiAplica() async {
    if (!mounted || _promptMostrado) return;
    final state = ref.read(authControllerProvider);
    if (!state.sugerirActivarHuella) return;
    _promptMostrado = true;

    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      backgroundColor: AppColors.surface,
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(24, 4, 24, 28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const CircleAvatar(
              radius: 28,
              backgroundColor: AppColors.primarySoft,
              child: Icon(Icons.fingerprint, size: 32, color: AppColors.primary),
            ),
            const SizedBox(height: 14),
            const Text(
              'Inicia más rápido con tu huella',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w700,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 6),
            const Text(
              'Activa el acceso con huella digital para entrar la próxima vez sin volver a escribir tu contraseña.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 13.5, color: AppColors.textSecondary),
            ),
            const SizedBox(height: 20),
            ElevatedButton.icon(
              icon: const Icon(Icons.fingerprint),
              label: const Text('Activar acceso con huella'),
              onPressed: () async {
                final res = await ref
                    .read(authControllerProvider.notifier)
                    .activarBiometriaDetalle();
                if (!ctx.mounted) return;
                Navigator.of(ctx).pop();
                if (!mounted) return;
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text(
                      res.autenticado
                          ? 'Acceso con huella activado correctamente.'
                          : (res.mensaje ?? 'No se pudo activar la huella.'),
                    ),
                  ),
                );
              },
            ),
            const SizedBox(height: 8),
            TextButton(
              onPressed: () {
                ref
                    .read(authControllerProvider.notifier)
                    .descartarSugerenciaHuella();
                Navigator.of(ctx).pop();
              },
              child: const Text('Ahora no'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(_titulos[_tab])),
      body: IndexedStack(
        index: _tab,
        children: [
          InicioPage(onIrATab: (i) => setState(() => _tab = i)),
          const CatalogoPage(),
          const HistorialPage(),
          const PerfilPage(),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (i) => setState(() => _tab = i),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home_rounded),
            label: 'Inicio',
          ),
          NavigationDestination(
            icon: Icon(Icons.grid_view_outlined),
            selectedIcon: Icon(Icons.grid_view_rounded),
            label: 'Catálogo',
          ),
          NavigationDestination(
            icon: Icon(Icons.receipt_long_outlined),
            selectedIcon: Icon(Icons.receipt_long_rounded),
            label: 'Historial',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person_rounded),
            label: 'Perfil',
          ),
        ],
      ),
    );
  }
}
