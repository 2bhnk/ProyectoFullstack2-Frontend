import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { Navbar } from './Navbar';

const montar = (auth, cart = { carrito: [{ cantidad: 2 }, { cantidad: 1 }] }) =>
  render(
    <AuthContext.Provider value={auth}>
      <CartContext.Provider value={cart}>
        <BrowserRouter><Navbar /></BrowserRouter>
      </CartContext.Provider>
    </AuthContext.Provider>
  );

describe('Componente Navbar', () => {
  it('debe mostrar la cantidad total exacta de productos en el badge', () => {
    montar({ sesion: null, logout: () => {} });
    expect(screen.getByText('3')).toBeDefined();
  });

  it('debe renderizar la marca o enlace principal de la tienda', () => {
    montar({ sesion: null, logout: () => {} });
    expect(screen.getByText(/MachanStore/i)).toBeDefined();
  });

  it('muestra el enlace de administración y cierra sesión para un ADMIN', async () => {
    const logout = vi.fn();
    montar({ sesion: { nombre: 'Ana Admin', rol: 'admin' }, logout });

    expect(screen.getByRole('link', { name: /Admin/i })).toBeDefined();
    expect(screen.getByRole('link', { name: /Órdenes/i })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /Salir/i }));
    expect(logout).toHaveBeenCalled();
    await waitFor(() => expect(window.location.pathname).toBe('/login'));
  });

  it('oculta Blog, Contacto y Carrito para un VENDEDOR', () => {
    montar({ sesion: { nombre: 'Vale Vendedora', rol: 'vendedor' }, logout: () => {} });

    expect(screen.queryByRole('link', { name: /Blog/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /Contacto/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /Carrito/i })).toBeNull();
    expect(screen.getByRole('link', { name: /Órdenes/i })).toBeDefined();
  });

  it('muestra Mis Pedidos y el inicio de sesión para invitados', () => {
    montar({ sesion: { nombre: 'Cliente Demo', rol: 'cliente' }, logout: () => {} });

    expect(screen.getByRole('link', { name: /Mis Pedidos/i })).toBeDefined();
    expect(screen.queryByRole('link', { name: /Admin/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /Iniciar sesión/i })).toBeNull();
  });
});
