import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { ProductCard } from './ProductCard';
import { CartContext, CartProvider } from '../context/CartContext';

describe('Componente ProductCard', () => {
  const productoMock = {
    id: 'machan-test',
    nombre: 'Figura Aston Machan Prueba',
    precio: 50000,
    imagen: '/img.jpg',
    stock: 5
  };

  const montarConContexto = (agregarAlCarrito, producto = productoMock) =>
    render(
      <CartContext.Provider value={{ agregarAlCarrito }}>
        <BrowserRouter><ProductCard producto={producto} /></BrowserRouter>
      </CartContext.Provider>
    );

  it('debe renderizar el nombre del producto en pantalla', () => {
    render(
      <CartProvider>
        <BrowserRouter><ProductCard producto={productoMock} /></BrowserRouter>
      </CartProvider>
    );
    expect(screen.getByText('Figura Aston Machan Prueba')).toBeDefined();
  });

  it('debe contener un enlace que dirija a la vista de detalle del producto', () => {
    render(
      <CartProvider>
        <BrowserRouter><ProductCard producto={productoMock} /></BrowserRouter>
      </CartProvider>
    );
    const enlace = screen.getByRole('link');
    expect(enlace.getAttribute('href')).toBe('/producto/machan-test');
  });

  it('debe contener la imagen del producto con su texto alternativo', () => {
    render(
      <CartProvider>
        <BrowserRouter><ProductCard producto={productoMock} /></BrowserRouter>
      </CartProvider>
    );
    const imagen = screen.getByRole('img');
    expect(imagen.getAttribute('alt')).toBe('Figura Aston Machan Prueba');
  });

  it('agrega el producto al carrito y muestra confirmación', () => {
    const agregar = vi.fn().mockReturnValue(true);
    montarConContexto(agregar);

    fireEvent.click(screen.getByRole('button', { name: 'Añadir' }));

    expect(agregar).toHaveBeenCalledWith(productoMock, 1);
    expect(screen.getByRole('button', { name: /Añadido/i })).toBeDefined();
  });

  it('deshabilita el botón cuando el producto está agotado', () => {
    const agregar = vi.fn();
    montarConContexto(agregar, { ...productoMock, stock: 0 });

    const boton = screen.getByRole('button', { name: 'Agotado' });
    expect(boton.disabled).toBe(true);
  });
});
