import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/error/failure.dart';
import '../../../core/theme/app_theme.dart';
import '../domain/producto.dart';
import '../../compras/presentation/comprar_page.dart';
import 'catalogo_providers.dart';
import 'service_icons.dart';

class CatalogoPage extends ConsumerStatefulWidget {
  const CatalogoPage({super.key});
  @override
  ConsumerState<CatalogoPage> createState() => _CatalogoPageState();
}

class _CatalogoPageState extends ConsumerState<CatalogoPage> {
  final _busquedaCtrl = TextEditingController();
  String _busqueda = '';
  String? _categoria;
  String _rango = 'any';

  static const _rangos = <String, String>{
    'any': 'Cualquier precio',
    '0-50': 'Hasta \$50',
    '50-150': '\$50 a \$150',
    '150-500': '\$150 a \$500',
    '500+': 'Más de \$500',
    'variable': 'Importe variable',
  };

  static bool _enRango(double precio, String id) {
    final variable = precio == 0;
    switch (id) {
      case 'variable':
        return variable;
      case '0-50':
        return !variable && precio <= 50;
      case '50-150':
        return !variable && precio > 50 && precio <= 150;
      case '150-500':
        return !variable && precio > 150 && precio <= 500;
      case '500+':
        return !variable && precio > 500;
      default:
        return true;
    }
  }

  bool get _hayFiltros =>
      _categoria != null || _rango != 'any' || _busqueda.isNotEmpty;

  void _limpiarFiltros() {
    _busquedaCtrl.clear();
    setState(() {
      _busqueda = '';
      _categoria = null;
      _rango = 'any';
    });
  }

  @override
  void dispose() {
    _busquedaCtrl.dispose();
    super.dispose();
  }

  Widget _sinResultados() {
    return const Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.search_off_rounded,
              size: 48, color: AppColors.textSecondary),
          SizedBox(height: 8),
          Text(
            'Sin resultados',
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w600,
              color: AppColors.textPrimary,
            ),
          ),
          SizedBox(height: 4),
          Text(
            'Prueba con otros filtros o limpia la búsqueda.',
            style: TextStyle(color: AppColors.textSecondary),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final asyncProductos = ref.watch(catalogoProvider);

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: TextField(
            controller: _busquedaCtrl,
            decoration: InputDecoration(
              hintText: 'Buscar producto o servicio...',
              prefixIcon: const Icon(Icons.search),
              suffixIcon: _busqueda.isNotEmpty
                  ? IconButton(
                      icon: const Icon(Icons.close),
                      onPressed: () {
                        _busquedaCtrl.clear();
                        setState(() => _busqueda = '');
                      },
                    )
                  : null,
            ),
            onChanged: (v) => setState(() => _busqueda = v.trim().toLowerCase()),
          ),
        ),
        Expanded(
          child: asyncProductos.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.cloud_off_outlined,
                        size: 48, color: AppColors.textSecondary),
                    const SizedBox(height: 12),
                    Text(
                      'No se pudo cargar el catálogo.\n${mensajeDeError(e)}',
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: AppColors.textSecondary),
                    ),
                    const SizedBox(height: 16),
                    OutlinedButton.icon(
                      onPressed: () => ref.invalidate(catalogoProvider),
                      icon: const Icon(Icons.refresh),
                      label: const Text('Reintentar'),
                    ),
                  ],
                ),
              ),
            ),
            data: (productos) {
              final conteoCat = <String, int>{};
              for (final p in productos) {
                final cat = categoriaServicio(p.servicio);
                conteoCat[cat] = (conteoCat[cat] ?? 0) + 1;
              }
              final categorias = conteoCat.keys.toList()
                ..sort((a, b) => conteoCat[b]!.compareTo(conteoCat[a]!));

              final filtrados = productos.where((p) {
                if (_categoria != null &&
                    categoriaServicio(p.servicio) != _categoria) {
                  return false;
                }
                if (!_enRango(p.precio, _rango)) return false;
                if (_busqueda.isEmpty) return true;
                return p.producto.toLowerCase().contains(_busqueda) ||
                    p.servicio.toLowerCase().contains(_busqueda) ||
                    '${p.idProducto}'.contains(_busqueda);
              }).toList();
              final barraFiltros = Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SizedBox(
                    height: 44,
                    child: ListView(
                      scrollDirection: Axis.horizontal,
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      children: [
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            label: Text('Todos (${productos.length})'),
                            selected: _categoria == null,
                            onSelected: (_) =>
                                setState(() => _categoria = null),
                          ),
                        ),
                        for (final cat in categorias)
                          Padding(
                            padding: const EdgeInsets.only(right: 8),
                            child: ChoiceChip(
                              label: Text('$cat (${conteoCat[cat]})'),
                              selected: _categoria == cat,
                              onSelected: (s) =>
                                  setState(() => _categoria = s ? cat : null),
                            ),
                          ),
                      ],
                    ),
                  ),
                  SizedBox(
                    height: 44,
                    child: ListView(
                      scrollDirection: Axis.horizontal,
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      children: [
                        for (final e in _rangos.entries)
                          Padding(
                            padding: const EdgeInsets.only(right: 8),
                            child: FilterChip(
                              avatar: e.key == 'any'
                                  ? null
                                  : const Icon(Icons.payments_outlined,
                                      size: 16),
                              label: Text(e.value),
                              selected: _rango == e.key,
                              onSelected: (_) =>
                                  setState(() => _rango = e.key),
                            ),
                          ),
                      ],
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 4, 8, 4),
                    child: Row(
                      children: [
                        Expanded(
                          child: Text(
                            '${filtrados.length} de ${productos.length} servicios',
                            style: const TextStyle(
                                fontSize: 12.5,
                                color: AppColors.textSecondary),
                          ),
                        ),
                        if (_hayFiltros)
                          TextButton.icon(
                            onPressed: _limpiarFiltros,
                            icon: const Icon(Icons.filter_alt_off_outlined,
                                size: 16),
                            label: const Text('Limpiar filtros'),
                          ),
                      ],
                    ),
                  ),
                ],
              );
              if (filtrados.isEmpty) {
                return Column(
                  children: [
                    barraFiltros,
                    Expanded(child: _sinResultados()),
                  ],
                );
              }
              return Column(
                children: [
                  barraFiltros,
                  Expanded(
                    child: RefreshIndicator(
                      onRefresh: () => ref.refresh(catalogoProvider.future),
                      child: ListView.separated(
                        padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
                        itemCount: filtrados.length,
                        separatorBuilder: (_, _) => const SizedBox(height: 10),
                        itemBuilder: (_, i) =>
                            _ProductoCard(producto: filtrados[i]),
                      ),
                    ),
                  ),
                ],
              );
            },
          ),
        ),
      ],
    );
  }
}

class _ProductoCard extends StatelessWidget {
  final Producto producto;
  const _ProductoCard({required this.producto});

  @override
  Widget build(BuildContext context) {
    final estilo = estiloServicio(producto.servicio);
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => ComprarPage(producto: producto)),
        ),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          child: Row(
            children: [
              CircleAvatar(
                radius: 22,
                backgroundColor: estilo.color.withValues(alpha: 0.14),
                child: Icon(estilo.icon, color: estilo.color, size: 22),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      producto.producto,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      producto.servicio,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 12.5,
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              Text(
                '\$${producto.precio.toStringAsFixed(2)}',
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: AppColors.primary,
                ),
              ),
              const SizedBox(width: 4),
              const Icon(Icons.chevron_right,
                  color: AppColors.textSecondary, size: 20),
            ],
          ),
        ),
      ),
    );
  }
}
