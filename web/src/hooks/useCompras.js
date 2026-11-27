import { useCallback } from 'react';
import authApi, { extraerMensajeError } from '../api/authApi';

export function useCompras() {
  const listarCatalogo = useCallback(async (idServicio) => {
    try {
      const params = idServicio ? { idServicio } : {};
      const { data } = await authApi.get('/catalogos/productos', { params });
      return Array.isArray(data) ? data : data?.datos || [];
    } catch (err) {
      throw new Error(extraerMensajeError(err, 'No se pudo cargar el catálogo.'));
    }
  }, []);

  const obtenerProducto = useCallback(async (idProducto) => {
    try {
      const { data } = await authApi.get(`/catalogos/productos/${idProducto}`);
      return data?.datos || data;
    } catch (err) {
      throw new Error(extraerMensajeError(err, 'No se encontró el producto.'));
    }
  }, []);

  const obtenerCuentasCliente = useCallback(async (clienteId) => {
    try {
      const { data } = await authApi.post('/cuentas/buscar', { clienteId });
      return data?.datos || [];
    } catch (err) {
      throw new Error(extraerMensajeError(err, 'No se pudieron obtener tus cuentas.'));
    }
  }, []);

  const realizarCompra = useCallback(async (payload) => {
    try {
      const { data } = await authApi.post('/compras', payload);
      return data?.datos || data;
    } catch (err) {
      throw new Error(extraerMensajeError(err, 'No se pudo procesar la compra.'));
    }
  }, []);

  const obtenerHistorial = useCallback(async () => {
    try {
      const { data } = await authApi.get('/compras/historial');
      return data?.datos || [];
    } catch (err) {
      throw new Error(extraerMensajeError(err, 'No se pudo obtener el historial.'));
    }
  }, []);

  return {
    listarCatalogo,
    obtenerProducto,
    obtenerCuentasCliente,
    realizarCompra,
    obtenerHistorial,
  };
}
