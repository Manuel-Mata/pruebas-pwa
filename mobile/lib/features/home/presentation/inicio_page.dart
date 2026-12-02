import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/theme/app_theme.dart';
import '../../compras/presentation/compras_providers.dart';
import '../../compras/presentation/ticket_widget.dart';

class InicioPage extends ConsumerStatefulWidget {
  final void Function(int tab) onIrATab;
  const InicioPage({super.key, required this.onIrATab});

  @override
  ConsumerState<InicioPage> createState() => _InicioPageState();
}

class _InicioPageState extends ConsumerState<InicioPage> {
  bool _verSaldo = true;

  @override
  Widget build(BuildContext context) {
    final cuentas = ref.watch(misCuentasProvider);
    final historial = ref.watch(historialProvider);

    return RefreshIndicator(
      onRefresh: () async {
        ref.invalidate(misCuentasProvider);
        ref.invalidate(historialProvider);
        await ref.read(misCuentasProvider.future);
      },
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Hero
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [AppColors.primaryDark, AppColors.accent],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(24),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.18),
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: const Text(
                    'GESTOPAGO',
                    style: TextStyle(
                      color: Color(0xFFBFDBFE),
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      letterSpacing: 1,
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                const Text(
                  'Paga tus servicios\nsin complicaciones',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 26,
                    height: 1.15,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Recargas, luz, agua, internet y más, con comprobante único.',
                  style: TextStyle(color: Color(0xFFE0F2FE), fontSize: 13.5),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: FilledButton.icon(
                        style: FilledButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: AppColors.primaryDark,
                        ),
                        onPressed: () => widget.onIrATab(1),
                        icon: const Icon(Icons.grid_view_rounded, size: 18),
                        label: const Text('Catálogo'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: OutlinedButton.icon(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: Colors.white,
                          side: const BorderSide(color: Colors.white70),
                        ),
                        onPressed: () => widget.onIrATab(2),
                        icon: const Icon(Icons.receipt_long, size: 18),
                        label: const Text('Historial'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Saldo
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [AppColors.primary, AppColors.primaryDark],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Saldo disponible',
                        style: TextStyle(color: Color(0xFFDBEAFE))),
                    IconButton(
                      onPressed: () => setState(() => _verSaldo = !_verSaldo),
                      icon: Icon(
                        _verSaldo
                            ? Icons.visibility_outlined
                            : Icons.visibility_off_outlined,
                        color: Colors.white,
                        size: 20,
                      ),
                    ),
                  ],
                ),
                cuentas.when(
                  loading: () => const SizedBox(
                    height: 36,
                    child: Align(
                      alignment: Alignment.centerLeft,
                      child: SizedBox(
                        width: 22,
                        height: 22,
                        child: CircularProgressIndicator(
                            strokeWidth: 2, color: Colors.white),
                      ),
                    ),
                  ),
                  error: (e, _) => const Text('No se pudo cargar el saldo',
                      style: TextStyle(color: Colors.white)),
                  data: (lista) {
                    final total =
                        lista.fold<double>(0, (s, c) => s + c.saldo);
                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _verSaldo
                              ? '\$${total.toStringAsFixed(2)} MXN'
                              : '••••••',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 32,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        if (lista.isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text(
                              'Cuenta ${lista.first.numeroCuenta}',
                              style: const TextStyle(
                                  color: Color(0xFFDBEAFE), fontSize: 12.5),
                            ),
                          ),
                      ],
                    );
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // Accesos rápidos
          const Text(
            'Accesos rápidos',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _Acceso(
                  icono: Icons.grid_view_rounded,
                  titulo: 'Pagar servicio',
                  onTap: () => widget.onIrATab(1),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _Acceso(
                  icono: Icons.receipt_long_rounded,
                  titulo: 'Mis comprobantes',
                  onTap: () => widget.onIrATab(2),
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),

          // Últimos movimientos
          const Text(
            'Últimos movimientos',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 10),
          historial.when(
            loading: () => const LinearProgressIndicator(),
            error: (e, _) => const Text('No se pudo cargar el historial.',
                style: TextStyle(color: AppColors.textSecondary)),
            data: (lista) {
              if (lista.isEmpty) {
                return const Text('Aún no tienes compras.',
                    style: TextStyle(color: AppColors.textSecondary));
              }
              return Card(
                child: Column(
                  children: lista.take(3).map((t) {
                    final ok = t.estado == 'EXITOSA';
                    return ListTile(
                      onTap: () => mostrarTicket(context, t),
                      leading: CircleAvatar(
                        backgroundColor:
                            (ok ? AppColors.success : AppColors.error)
                                .withValues(alpha: 0.14),
                        child: Icon(
                          ok ? Icons.check_rounded : Icons.close_rounded,
                          color: ok ? AppColors.success : AppColors.error,
                        ),
                      ),
                      title: Text(t.productoNombre ?? 'Compra',
                          maxLines: 1, overflow: TextOverflow.ellipsis),
                      subtitle: Text(t.servicioNombre ?? ''),
                      trailing: Text('\$${t.monto.toStringAsFixed(2)}',
                          style:
                              const TextStyle(fontWeight: FontWeight.w700)),
                    );
                  }).toList(),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}

class _Acceso extends StatelessWidget {
  final IconData icono;
  final String titulo;
  final VoidCallback onTap;
  const _Acceso(
      {required this.icono, required this.titulo, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: onTap,
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              CircleAvatar(
                backgroundColor: AppColors.primarySoft,
                child: Icon(icono, color: AppColors.primary),
              ),
              const SizedBox(height: 10),
              Text(titulo,
                  style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      color: AppColors.textPrimary)),
            ],
          ),
        ),
      ),
    );
  }
}
