import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useContext, useState } from 'react';
import { CartContext, CartProvider } from './CartContext';
import { apiGet, apiPost, apiPut, apiDelete, leerSesion } from '../services/api';

vi.mock('../data/catalogo', () => ({
  CATALOGO_INICIAL: [{ id: 'mock-1', nombre: 'Test', precio: 1000, stock: 10 }],
  CLAVE_INVENTARIO: 'inv_test',
  CLAVE_CARRITO: 'cart_test',
  CLAVE_CUPON: 'cupon_test'
}));

vi.mock('../services/api', () => ({
  apiGet: vi.fn().mockResolvedValue([]),
  apiPost: vi.fn(),
  apiPut: vi.fn(),
  apiDelete: vi.fn(),
  leerSesion: vi.fn(() => ({ token: 'jwt-test', refreshToken: 'refresh-test' }))
}));

const ComponentePrueba = () => {
  const {
    inventario,
    carrito,
    agregarAlCarrito,
    alterarCantidad,
    borrarArticulo,
    vaciarCarrito,
    aplicarCupon,
    quitarCupon,
    cupon,
    procesarCompra,
    recargarInventario,
    actualizarStockAdmin,
    restablecerInventario,
    crearProductoAdmin,
    editarProductoAdmin,
    eliminarProductoAdmin,
    mostrarNotificacion
  } = useContext(CartContext);
  const [resultado, setResultado] = useState('');
  const [ultimaOperacion, setUltimaOperacion] = useState('');

  const comprar = async () => {
    const res = await procesarCompra({
      direccionDespacho: 'Av. Test 123',
      comunaDespacho: 'Santiago',
      metodoPago: 'TARJETA',
      numeroTarjeta: '1234567890123456'
    });
    setResultado(res.boleta?.estadoPago || res.mensaje || 'sin-resultado');
  };

  return (
    <div>
      <span data-testid="contador-carrito">{carrito.length}</span>
      <span data-testid="cantidad-item">{carrito[0]?.cantidad ?? 0}</span>
      <span data-testid="total-inventario">{inventario.length}</span>
      <span data-testid="estado-cupon">{cupon ? 'activo' : 'inactivo'}</span>
      <span data-testid="resultado-compra">{resultado}</span>
      <button onClick={() => agregarAlCarrito({ id: 'mock-1', nombre: 'Test', precio: 1000 }, 1)}>Normal</button>
      <button onClick={() => agregarAlCarrito({ id: 'mock-1', nombre: 'Test', precio: 1000 }, 99)}>Exceso</button>
      <button onClick={() => agregarAlCarrito({ id: 'inexistente', nombre: 'Nada', precio: 1000 }, 1)}>Agotado</button>
      <button onClick={() => alterarCantidad('mock-1', 1)}>Incrementar</button>
      <button onClick={() => alterarCantidad('mock-1', -1)}>Disminuir</button>
      <button onClick={() => borrarArticulo('mock-1')}>Borrar articulo</button>
      <button onClick={vaciarCarrito}>Vaciar carrito</button>
      <button onClick={() => aplicarCupon('CUPON_FALSO')}>Malo</button>
      <button onClick={() => aplicarCupon('DUOC20')}>Cupon bueno</button>
      <button onClick={quitarCupon}>Quitar cupon</button>
      <button onClick={comprar}>Comprar</button>
      <button onClick={() => actualizarStockAdmin('mock-1', 5)}>Guardar stock</button>
      <button onClick={restablecerInventario}>Restablecer inventario</button>
      <button onClick={recargarInventario}>Recargar inventario</button>
      <button
        onClick={async () => {
          const res = await crearProductoAdmin({ id: 'nuevo', nombre: 'Nuevo', precio: 1000, stock: 2 });
          setUltimaOperacion(res.exito ? 'crear-ok' : `crear-error:${res.mensaje}`);
        }}
      >
        Crear producto
      </button>
      <button
        onClick={async () => {
          const res = await editarProductoAdmin('nuevo', { nombre: 'Editado' });
          setUltimaOperacion(res.exito ? 'editar-ok' : `editar-error:${res.mensaje}`);
        }}
      >
        Editar producto
      </button>
      <button
        onClick={async () => {
          const res = await eliminarProductoAdmin('nuevo');
          setUltimaOperacion(res.exito ? 'eliminar-ok' : `eliminar-error:${res.mensaje}`);
        }}
      >
        Eliminar producto
      </button>
      <button
        onClick={async () => {
          const res = await actualizarStockAdmin('mock-1', 5);
          setUltimaOperacion(res.exito ? 'stock-ok' : `stock-error:${res.mensaje}`);
        }}
      >
        Guardar stock con resultado
      </button>
      <button
        onClick={async () => {
          const res = await restablecerInventario();
          setUltimaOperacion(res.exito ? 'restablecer-ok' : `restablecer-error:${res.mensaje}`);
        }}
      >
        Restablecer con resultado
      </button>
      <button onClick={() => mostrarNotificacion('Mensaje de prueba', 'success')}>Notificar</button>
      <span data-testid="ultima-operacion">{ultimaOperacion}</span>
    </div>
  );
};

const montar = () =>
  render(
    <CartProvider>
      <ComponentePrueba />
    </CartProvider>
  );

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  apiGet.mockResolvedValue([]);
});

describe('Lógica de CartContext', () => {
  it('debe agregar un nuevo producto pasando la validación de stock', async () => {
    montar();
    fireEvent.click(screen.getByText('Normal'));
    await waitFor(() => expect(screen.getByTestId('contador-carrito').textContent).toBe('1'));
  });

  it('debe bloquear la adición si se supera el stock disponible', async () => {
    montar();
    fireEvent.click(screen.getByText('Exceso'));
    await waitFor(() => expect(screen.getByTestId('contador-carrito').textContent).toBe('0'));
  });

  it('debe rechazar la aplicación de un cupón inválido', async () => {
    montar();
    fireEvent.click(screen.getByText('Malo'));
    await waitFor(() => expect(screen.getByTestId('estado-cupon').textContent).toBe('inactivo'));
  });

  it('envía el checkout completo (despacho + tarjeta) al backend', async () => {
    apiPost.mockResolvedValue({
      id: 7,
      estado: 'PAGADA',
      estadoPago: 'APROBADO',
      total: 5990
    });
    montar();
    fireEvent.click(screen.getByText('Normal'));
    await waitFor(() => expect(screen.getByTestId('contador-carrito').textContent).toBe('1'));

    fireEvent.click(screen.getByText('Comprar'));

    await waitFor(() =>
      expect(apiPost).toHaveBeenCalledWith(
        '/api/v1/boletas',
        {
          items: [{ productoId: 'mock-1', cantidad: 1 }],
          cupon: null,
          direccionDespacho: 'Av. Test 123',
          comunaDespacho: 'Santiago',
          metodoPago: 'TARJETA',
          numeroTarjeta: '1234567890123456'
        },
        'jwt-test'
      )
    );
    await waitFor(() => expect(screen.getByTestId('resultado-compra').textContent).toBe('APROBADO'));
    expect(screen.getByTestId('contador-carrito').textContent).toBe('0');
  });

  it('informa el pago rechazado y no deja el carrito con stock descontado', async () => {
    apiPost.mockResolvedValue({
      id: 8,
      estado: 'RECHAZADA',
      estadoPago: 'RECHAZADO',
      total: 5990
    });
    montar();
    fireEvent.click(screen.getByText('Normal'));
    await waitFor(() => expect(screen.getByTestId('contador-carrito').textContent).toBe('1'));

    fireEvent.click(screen.getByText('Comprar'));

    await waitFor(() => expect(screen.getByTestId('resultado-compra').textContent).toBe('RECHAZADO'));
    expect(screen.getByText(/Pago rechazado/i)).toBeDefined();
  });

  it('crea, edita y elimina productos vía API de administración', async () => {
    apiPost.mockResolvedValue({});
    apiPut.mockResolvedValue({});
    apiDelete.mockResolvedValue(null);
    montar();

    fireEvent.click(screen.getByText('Crear producto'));
    await waitFor(() =>
      expect(apiPost).toHaveBeenCalledWith(
        '/api/v1/productos',
        { id: 'nuevo', nombre: 'Nuevo', precio: 1000, stock: 2 },
        'jwt-test'
      )
    );

    fireEvent.click(screen.getByText('Editar producto'));
    await waitFor(() =>
      expect(apiPut).toHaveBeenCalledWith('/api/v1/productos/nuevo', { nombre: 'Editado' }, 'jwt-test')
    );

    fireEvent.click(screen.getByText('Eliminar producto'));
    await waitFor(() => expect(apiDelete).toHaveBeenCalledWith('/api/v1/productos/nuevo', 'jwt-test'));
  });

  it('aplica y quita un cupón válido', async () => {
    montar();
    fireEvent.click(screen.getByText('Normal'));
    await waitFor(() => expect(screen.getByTestId('contador-carrito').textContent).toBe('1'));

    fireEvent.click(screen.getByText('Cupon bueno'));
    await waitFor(() => expect(screen.getByTestId('estado-cupon').textContent).toBe('activo'));

    fireEvent.click(screen.getByText('Quitar cupon'));
    await waitFor(() => expect(screen.getByTestId('estado-cupon').textContent).toBe('inactivo'));
  });

  it('bloquea productos inexistentes o agotados', async () => {
    montar();
    fireEvent.click(screen.getByText('Agotado'));
    await waitFor(() => expect(screen.getByTestId('contador-carrito').textContent).toBe('0'));
  });

  it('incrementa, decrementa y elimina artículos del carrito', async () => {
    montar();
    fireEvent.click(screen.getByText('Normal'));
    await waitFor(() => expect(screen.getByTestId('cantidad-item').textContent).toBe('1'));

    fireEvent.click(screen.getByText('Incrementar'));
    await waitFor(() => expect(screen.getByTestId('cantidad-item').textContent).toBe('2'));

    fireEvent.click(screen.getByText('Disminuir'));
    fireEvent.click(screen.getByText('Disminuir'));
    await waitFor(() => expect(screen.getByTestId('contador-carrito').textContent).toBe('0'));
  });

  it('borra un artículo y vacía el carrito', async () => {
    montar();
    fireEvent.click(screen.getByText('Normal'));
    await waitFor(() => expect(screen.getByTestId('contador-carrito').textContent).toBe('1'));

    fireEvent.click(screen.getByText('Borrar articulo'));
    await waitFor(() => expect(screen.getByTestId('contador-carrito').textContent).toBe('0'));

    fireEvent.click(screen.getByText('Normal'));
    await waitFor(() => expect(screen.getByTestId('contador-carrito').textContent).toBe('1'));
    fireEvent.click(screen.getByText('Vaciar carrito'));
    await waitFor(() => expect(screen.getByTestId('contador-carrito').textContent).toBe('0'));
  });

  it('actualiza stock, restablece inventario y recarga el catálogo', async () => {
    apiPut.mockResolvedValue({});
    apiGet.mockResolvedValue([{ id: 'mock-1', stock: 3, nombre: 'Test', precio: 1000 }]);
    montar();

    fireEvent.click(screen.getByText('Guardar stock'));
    await waitFor(() =>
      expect(apiPut).toHaveBeenCalledWith('/api/v1/productos/mock-1/stock', { stock: 5 }, 'jwt-test')
    );

    fireEvent.click(screen.getByText('Restablecer inventario'));
    await waitFor(() =>
      expect(apiPut).toHaveBeenCalledWith('/api/v1/productos/mock-1/stock', { stock: 10 }, 'jwt-test')
    );

    fireEvent.click(screen.getByText('Recargar inventario'));
    await waitFor(() => expect(apiGet).toHaveBeenCalledWith('/api/v2/productos'));
  });

  it('devuelve un error cuando la API rechaza la actualización de stock', async () => {
    apiPut.mockRejectedValue(new Error('403 sin permiso'));
    montar();

    fireEvent.click(screen.getByText('Guardar stock con resultado'));

    await waitFor(() =>
      expect(screen.getByTestId('ultima-operacion').textContent).toBe('stock-error:403 sin permiso')
    );
  });

  it('devuelve un error cuando la API rechaza restablecer el inventario', async () => {
    apiPut.mockRejectedValue(new Error('500 del servidor'));
    montar();

    fireEvent.click(screen.getByText('Restablecer con resultado'));

    await waitFor(() =>
      expect(screen.getByTestId('ultima-operacion').textContent).toBe('restablecer-error:500 del servidor')
    );
  });

  it('restablece el inventario localmente cuando no hay sesión activa', async () => {
    leerSesion.mockReturnValueOnce(null);
    montar();

    fireEvent.click(screen.getByText('Restablecer con resultado'));

    await waitFor(() =>
      expect(screen.getByTestId('ultima-operacion').textContent).toBe('restablecer-ok')
    );
    expect(apiPut).not.toHaveBeenCalled();
    expect(screen.getByTestId('total-inventario').textContent).toBe('1');
  });

  it('muestra y cierra la notificación toast', async () => {
    montar();

    fireEvent.click(screen.getByText('Notificar'));

    const alerta = await screen.findByRole('alert');
    expect(within(alerta).getByText('Mensaje de prueba')).toBeDefined();

    fireEvent.click(within(alerta).getByRole('button'));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('bloquea la compra si no hay sesión activa', async () => {
    montar();
    fireEvent.click(screen.getByText('Normal'));
    await waitFor(() => expect(screen.getByTestId('contador-carrito').textContent).toBe('1'));

    leerSesion.mockReturnValueOnce(null);
    fireEvent.click(screen.getByText('Comprar'));

    expect(apiPost).not.toHaveBeenCalled();
    expect(await screen.findByText(/Debes iniciar sesión para finalizar tu compra/i)).toBeDefined();
    expect(screen.getByTestId('resultado-compra').textContent).toBe('sin-resultado');
  });

  it('devuelve un error cuando el backend rechaza la compra', async () => {
    apiPost.mockRejectedValue(new Error('Stock insuficiente en el servidor'));
    montar();
    fireEvent.click(screen.getByText('Normal'));
    await waitFor(() => expect(screen.getByTestId('contador-carrito').textContent).toBe('1'));

    fireEvent.click(screen.getByText('Comprar'));

    await waitFor(() =>
      expect(screen.getByTestId('resultado-compra').textContent).toBe('Stock insuficiente en el servidor')
    );
    const alerta = await screen.findByRole('alert');
    expect(within(alerta).getByText(/Stock insuficiente en el servidor/i)).toBeDefined();
  });

  it('informa el error cuando la API rechaza crear un producto', async () => {
    apiPost.mockRejectedValue(new Error('Slug ya existe'));
    montar();

    fireEvent.click(screen.getByText('Crear producto'));

    await waitFor(() =>
      expect(screen.getByTestId('ultima-operacion').textContent).toBe('crear-error:Slug ya existe')
    );
  });

  it('informa el error cuando la API rechaza editar un producto', async () => {
    apiPut.mockRejectedValue(new Error('404 producto inexistente'));
    montar();

    fireEvent.click(screen.getByText('Editar producto'));

    await waitFor(() =>
      expect(screen.getByTestId('ultima-operacion').textContent).toBe('editar-error:404 producto inexistente')
    );
  });

  it('informa el error cuando la API rechaza eliminar un producto', async () => {
    apiDelete.mockRejectedValue(new Error('409 producto ya vendido'));
    montar();

    fireEvent.click(screen.getByText('Eliminar producto'));

    await waitFor(() =>
      expect(screen.getByTestId('ultima-operacion').textContent).toBe('eliminar-error:409 producto ya vendido')
    );
  });
});
