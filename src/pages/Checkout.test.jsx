import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { Checkout } from './Checkout';

const boletaBase = {
  id: 7,
  estado: 'PAGADA',
  estadoPago: 'APROBADO',
  metodoPago: 'TARJETA',
  tarjetaUltimos4: '3456',
  direccionDespacho: 'Av. Test 123',
  comunaDespacho: 'Santiago',
  subtotal: 10000,
  descuento: 0,
  costoDespacho: 4990,
  total: 14990,
  detalles: []
};

const renderCheckout = (cartOverrides = {}) => {
  const cart = {
    carrito: [{ id: 'p1', nombre: 'Figura Test', precio: 10000, cantidad: 1 }],
    cupon: null,
    procesarCompra: vi.fn().mockResolvedValue({ exito: true, boleta: boletaBase }),
    ...cartOverrides
  };
  const auth = { sesion: { direccion: '' } };

  render(
    <AuthContext.Provider value={auth}>
      <CartContext.Provider value={cart}>
        <BrowserRouter><Checkout /></BrowserRouter>
      </CartContext.Provider>
    </AuthContext.Provider>
  );
  return cart;
};

const completarFormulario = () => {
  fireEvent.change(screen.getByLabelText('Dirección'), { target: { value: 'Av. Test 123' } });
  fireEvent.change(screen.getByLabelText('Comuna'), { target: { value: 'Santiago' } });
  fireEvent.change(screen.getByLabelText('Número de tarjeta'), { target: { value: '1234567890123456' } });
};

describe('Página Checkout', () => {
  it('muestra el resumen con despacho y el total correcto', () => {
    renderCheckout();
    expect(screen.getByRole('heading', { level: 1, name: /Finalizar compra/i })).toBeDefined();
    expect(screen.getByText('Figura Test × 1')).toBeDefined();
    expect(screen.getAllByText(/\$4\.990/).length).toBeGreaterThan(0);
    expect(screen.getByText(/\$14\.990/)).toBeDefined();
  });

  it('envía dirección, comuna y tarjeta al procesar la compra', async () => {
    const cart = renderCheckout();
    completarFormulario();
    fireEvent.click(screen.getByRole('button', { name: /Pagar y confirmar/i }));

    await waitFor(() =>
      expect(cart.procesarCompra).toHaveBeenCalledWith({
        direccionDespacho: 'Av. Test 123',
        comunaDespacho: 'Santiago',
        metodoPago: 'TARJETA',
        numeroTarjeta: '1234567890123456'
      })
    );
    await waitFor(() => expect(screen.getByText(/Compra confirmada/i)).toBeDefined());
  });

  it('valida los campos obligatorios antes de enviar', () => {
    const cart = renderCheckout();
    fireEvent.click(screen.getByRole('button', { name: /Pagar y confirmar/i }));

    expect(cart.procesarCompra).not.toHaveBeenCalled();
    expect(screen.getByText(/calle y número/i)).toBeDefined();
    expect(screen.getByText(/comuna de despacho/i)).toBeDefined();
    expect(screen.getByText(/16 dígitos/i)).toBeDefined();
  });

  it('muestra el rechazo del pago sin confirmar la compra', async () => {
    renderCheckout({
      procesarCompra: vi.fn().mockResolvedValue({
        exito: true,
        boleta: { ...boletaBase, estado: 'RECHAZADA', estadoPago: 'RECHAZADO' }
      })
    });
    completarFormulario();
    fireEvent.click(screen.getByRole('button', { name: /Pagar y confirmar/i }));

    await waitFor(() => expect(screen.getByText(/Pago rechazado/i)).toBeDefined());
    expect(screen.getByText(/No se descontó stock/i)).toBeDefined();
  });

  it('muestra un estado vacío si no hay productos', () => {
    renderCheckout({ carrito: [] });
    expect(screen.getByText(/carrito está vacío/i)).toBeDefined();
  });

  it('permite cambiar el método de pago a transferencia', () => {
    renderCheckout();
    expect(screen.getByLabelText('Número de tarjeta')).toBeDefined();

    fireEvent.click(screen.getByLabelText('Transferencia bancaria'));

    expect(screen.queryByLabelText('Número de tarjeta')).toBeNull();
    expect(screen.getByLabelText('Transferencia bancaria').checked).toBe(true);
  });
});
