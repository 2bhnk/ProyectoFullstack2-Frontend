import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Login } from './Login';

const renderLogin = (login) => {
  render(
    <AuthContext.Provider value={{ login }}>
      <BrowserRouter><Login /></BrowserRouter>
    </AuthContext.Provider>
  );
};

const escribir = (label, valor) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value: valor } });

const completarCredenciales = () => {
  escribir('Correo Electrónico:', 'cliente@machanstore.cl');
  escribir('Contraseña:', 'cliente123');
};

beforeEach(() => {
  // Cada prueba parte desde la ruta de login para que las redirecciones se puedan verificar.
  window.history.replaceState({}, '', '/login');
});

describe('Página Login', () => {
  it('renderiza el formulario con correo, contraseña, botón y enlace de registro', () => {
    renderLogin(vi.fn());

    expect(screen.getByRole('heading', { name: /Iniciar Sesión/ })).toBeDefined();
    expect(screen.getByLabelText('Correo Electrónico:')).toBeDefined();
    expect(screen.getByLabelText('Contraseña:')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Ingresar' })).toBeDefined();
    expect(screen.getByRole('link', { name: /Regístrate aquí/ }).getAttribute('href')).toBe(
      '/registro'
    );
  });

  it('no muestra credenciales de prueba de administrador en el formulario', () => {
    renderLogin(vi.fn());

    expect(document.body.textContent).not.toContain('admin@machanstore.cl');
    expect(document.body.textContent).not.toContain('Cuenta Admin');
  });

  it('muestra los mensajes de validación al enviar el formulario vacío', async () => {
    const login = vi.fn();
    renderLogin(login);

    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(login).not.toHaveBeenCalled();
    expect(await screen.findByText('Ingresa tu correo.')).toBeDefined();
    expect(screen.getByText('Ingresa tu contraseña.')).toBeDefined();
  });

  it('muestra el mensaje del backend cuando las credenciales son incorrectas', async () => {
    const login = vi.fn().mockResolvedValue({ exito: false, mensaje: 'Credenciales incorrectas' });
    renderLogin(login);
    completarCredenciales();

    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    const alerta = await screen.findByText('Credenciales incorrectas');
    expect(alerta.className).toContain('alert-danger');
    expect(window.location.pathname).toBe('/login');
  });

  it('redirige al inicio después de iniciar sesión como cliente', async () => {
    const login = vi.fn().mockResolvedValue({ exito: true, usuario: { rol: 'cliente' } });
    renderLogin(login);
    completarCredenciales();

    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    await waitFor(() => expect(window.location.pathname).toBe('/'));
  });

  it('redirige al panel de administración cuando el rol es admin', async () => {
    const login = vi.fn().mockResolvedValue({ exito: true, usuario: { rol: 'admin' } });
    renderLogin(login);
    completarCredenciales();

    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    await waitFor(() => expect(window.location.pathname).toBe('/admin'));
  });
});

describe('Manipulación del DOM', () => {
  it('refleja en la propiedad value de los inputs lo que el usuario escribe', () => {
    renderLogin(vi.fn());

    const correo = screen.getByLabelText('Correo Electrónico:');
    const clave = screen.getByLabelText('Contraseña:');

    expect(correo.value).toBe('');
    expect(clave.value).toBe('');

    escribir('Correo Electrónico:', 'cliente@machanstore.cl');
    escribir('Contraseña:', 'cliente123');

    expect(correo.value).toBe('cliente@machanstore.cl');
    expect(clave.value).toBe('cliente123');
  });

  it('accede al formulario y a los campos con document.querySelector por id', () => {
    renderLogin(vi.fn());

    const formulario = document.querySelector('#formLogin');
    const campoCorreo = document.querySelector('#loginEmail');
    const campoClave = document.querySelector('#loginPassword');

    expect(formulario).not.toBeNull();
    expect(formulario.tagName).toBe('FORM');
    expect(campoCorreo.getAttribute('type')).toBe('email');
    expect(campoClave.getAttribute('type')).toBe('password');
    expect(campoCorreo.getAttribute('autocomplete')).toBe('email');
  });

  it('inserta mensajes de error en el DOM y los elimina al enviar datos válidos', async () => {
    const login = vi.fn().mockResolvedValue({ exito: false, mensaje: 'Error' });
    renderLogin(login);

    // Sin datos: los nodos de error aparecen
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    await screen.findByText('Ingresa tu correo.');
    expect(document.querySelectorAll('.text-danger').length).toBeGreaterThan(0);

    // Con datos: los nodos de error desaparecen del DOM
    completarCredenciales();
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    await waitFor(() => expect(document.querySelectorAll('.text-danger').length).toBe(0));
  });

  it('alterna la clase is-invalid del input según el resultado de la validación', async () => {
    const login = vi.fn().mockResolvedValue({ exito: false, mensaje: 'Error' });
    renderLogin(login);
    const campoCorreo = screen.getByLabelText('Correo Electrónico:');

    expect(campoCorreo.classList.contains('is-invalid')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    await screen.findByText('Ingresa tu correo.');
    expect(campoCorreo.classList.contains('is-invalid')).toBe(true);

    completarCredenciales();
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    await waitFor(() => expect(campoCorreo.classList.contains('is-invalid')).toBe(false));
  });

  it('agrega el mensaje de error global al DOM y lo elimina en el siguiente intento', async () => {
    const login = vi
      .fn()
      .mockResolvedValueOnce({ exito: false, mensaje: 'Credenciales incorrectas' })
      .mockResolvedValueOnce({ exito: true, usuario: { rol: 'cliente' } });
    renderLogin(login);
    completarCredenciales();

    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    await screen.findByText('Credenciales incorrectas');
    expect(document.querySelector('.alert-danger')).not.toBeNull();

    // Un nuevo envío limpia el mensaje global antes de validar de nuevo
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    await waitFor(() => expect(document.querySelector('.alert-danger')).toBeNull());
    expect(login).toHaveBeenCalledTimes(2);
  });
});
