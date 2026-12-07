import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { Carrito } from './Carrito';

describe('Página Carrito', () => {
  const baseMockContext = {
    carrito: [{ id: '1', nombre: 'Aston Machan (Umamusume)', precio: 50000, cantidad: 1 }],
    cupon: null,
    obtenerStockProducto: () => 10,
    alterarCantidad: vi.fn(),
    borrarArticulo: vi.fn(),
    vaciarCarrito: vi.fn(),
    procesarCompra: vi.fn(),
    quitarCupon: vi.fn(),
    aplicarCupon: vi.fn()
  };

  it('debe renderizar la vista con los productos simulados y el botón de pago', () => {
    render(
      <CartContext.Provider value={baseMockContext}>
        <BrowserRouter><Carrito /></BrowserRouter>
      </CartContext.Provider>
    );
    expect(screen.getByText('Aston Machan (Umamusume)')).toBeDefined();
    expect(screen.getByText('Finalizar Compra')).toBeDefined();
  });

  it('debe renderizar el estado de carrito vacío correctamente', () => {
    const mockContextVacio = { ...baseMockContext, carrito: [] };
    render(
      <CartContext.Provider value={mockContextVacio}>
        <BrowserRouter><Carrito /></BrowserRouter>
      </CartContext.Provider>
    );
    expect(screen.getByText(/vacío/i)).toBeDefined();
  });

  it('debe registrar el clic en el botón de finalizar compra', async () => {
    render(
      <CartContext.Provider value={baseMockContext}>
        <BrowserRouter><Carrito /></BrowserRouter>
      </CartContext.Provider>
    );
    fireEvent.click(screen.getByText('Finalizar Compra'));
    await waitFor(() => expect(window.location.pathname).toBe('/checkout'));
  });

  it('permite cambiar cantidades y eliminar artículos', () => {
    render(
      <CartContext.Provider value={baseMockContext}>
        <BrowserRouter><Carrito /></BrowserRouter>
      </CartContext.Provider>
    );

    fireEvent.click(screen.getByRole('button', { name: '+' }));
    expect(baseMockContext.alterarCantidad).toHaveBeenCalledWith('1', 1);

    fireEvent.click(screen.getByRole('button', { name: '−' }));
    expect(baseMockContext.alterarCantidad).toHaveBeenCalledWith('1', -1);

    fireEvent.click(screen.getByTitle('Eliminar figura'));
    expect(baseMockContext.borrarArticulo).toHaveBeenCalledWith('1');

    fireEvent.click(screen.getByRole('button', { name: /Vaciar Carrito/i }));
    expect(baseMockContext.vaciarCarrito).toHaveBeenCalled();
  });

  it('aplica un cupón válido y muestra el descuento', () => {
    const aplicarCupon = vi.fn().mockReturnValue({ exito: true, mensaje: 'Cupón aplicado' });
    render(
      <CartContext.Provider value={{ ...baseMockContext, aplicarCupon }}>
        <BrowserRouter><Carrito /></BrowserRouter>
      </CartContext.Provider>
    );

    fireEvent.change(screen.getByLabelText(/código o correo de descuento/i), {
      target: { value: 'DUOC20' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(aplicarCupon).toHaveBeenCalledWith('DUOC20');
    expect(screen.getByText('Cupón aplicado')).toBeDefined();
  });

  it('permite quitar un cupón ya aplicado', () => {
    const quitarCupon = vi.fn();
    render(
      <CartContext.Provider
        value={{ ...baseMockContext, cupon: { codigo: 'DUOC20', porcentaje: 0.2 }, quitarCupon }}
      >
        <BrowserRouter><Carrito /></BrowserRouter>
      </CartContext.Provider>
    );

    fireEvent.click(screen.getByText('(Quitar)'));
    expect(quitarCupon).toHaveBeenCalled();
  });
});