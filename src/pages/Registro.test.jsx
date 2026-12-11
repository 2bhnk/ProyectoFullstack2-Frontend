import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Registro } from './Registro';

const renderRegistro = (registrar, usuarios = []) => {
  render(
    <AuthContext.Provider value={{ usuarios, registrar }}>
      <BrowserRouter><Registro /></BrowserRouter>
    </AuthContext.Provider>
  );
};

const completarFormulario = ({ run = '18000001-1' } = {}) => {
  fireEvent.change(screen.getByLabelText('Nombre:'), { target: { value: 'Benjamín' } });
  fireEvent.change(screen.getByLabelText('Apellidos:'), { target: { value: 'Tapia Soto' } });
  fireEvent.change(screen.getByLabelText('RUN:'), { target: { value: run } });
  fireEvent.change(screen.getByLabelText('Correo Electrónico:'), {
    target: { value: 'benjamin@correo.cl' }
  });
  fireEvent.change(screen.getByLabelText('Dirección de despacho:'), {
    target: { value: 'Av. Providencia 1234, Santiago' }
  });
  fireEvent.change(screen.getByLabelText('Contraseña:'), { target: { value: 'secreto1' } });
  fireEvent.change(screen.getByLabelText('Confirmar Contraseña:'), { target: { value: 'secreto1' } });
};

beforeEach(() => {
  // shouldAdvanceTime permite que waitFor avance el reloj sin bloquearse.
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

describe('Página Registro', () => {
  it('exige un RUN con dígito verificador válido', () => {
    const registrar = vi.fn();
    renderRegistro(registrar);
    completarFormulario({ run: '18000004-9' });
    fireEvent.click(screen.getByRole('button', { name: /Registrarme/i }));

    expect(registrar).not.toHaveBeenCalled();
    expect(screen.getByText(/RUN válido/i)).toBeDefined();
  });

  it('envía todos los datos personales al registrarse', async () => {
    const registrar = vi.fn().mockResolvedValue({ exito: true });
    renderRegistro(registrar);
    completarFormulario();
    fireEvent.click(screen.getByRole('button', { name: /Registrarme/i }));

    await waitFor(() =>
      expect(registrar).toHaveBeenCalledWith({
        nombre: 'Benjamín',
        apellidos: 'Tapia Soto',
        run: '18000001-1',
        email: 'benjamin@correo.cl',
        password: 'secreto1',
        direccion: 'Av. Providencia 1234, Santiago'
      })
    );
  });

  it('normaliza el RUN quitando puntos antes de enviarlo', async () => {
    const registrar = vi.fn().mockResolvedValue({ exito: true });
    renderRegistro(registrar);
    completarFormulario({ run: '18.000.001-1' });
    fireEvent.click(screen.getByRole('button', { name: /Registrarme/i }));

    await waitFor(() =>
      expect(registrar).toHaveBeenCalledWith(expect.objectContaining({ run: '18000001-1' }))
    );
  });

  it('valida que las contraseñas coincidan', () => {
    const registrar = vi.fn();
    renderRegistro(registrar);
    completarFormulario();
    fireEvent.change(screen.getByLabelText('Confirmar Contraseña:'), { target: { value: 'otra-clave' } });
    fireEvent.click(screen.getByRole('button', { name: /Registrarme/i }));

    expect(registrar).not.toHaveBeenCalled();
    expect(screen.getByText(/no coinciden/i)).toBeDefined();
  });

  it('rechaza un correo con formato inválido', () => {
    const registrar = vi.fn();
    renderRegistro(registrar);
    completarFormulario();
    fireEvent.change(screen.getByLabelText('Correo Electrónico:'), { target: { value: 'correo-sin-arroba' } });
    fireEvent.click(screen.getByRole('button', { name: /Registrarme/i }));

    expect(registrar).not.toHaveBeenCalled();
    expect(screen.getByText(/correo electrónico válido/i)).toBeDefined();
  });

  it('detecta un correo que ya está registrado (sin importar mayúsculas)', () => {
    const registrar = vi.fn();
    renderRegistro(registrar, [{ email: 'BENJAMIN@CORREO.CL' }]);
    completarFormulario();
    fireEvent.click(screen.getByRole('button', { name: /Registrarme/i }));

    expect(registrar).not.toHaveBeenCalled();
    expect(screen.getByText(/ya se encuentra registrado/i)).toBeDefined();
  });

  it('exige una dirección de despacho completa', () => {
    const registrar = vi.fn();
    renderRegistro(registrar);
    completarFormulario();
    fireEvent.change(screen.getByLabelText('Dirección de despacho:'), { target: { value: 'Av.' } });
    fireEvent.click(screen.getByRole('button', { name: /Registrarme/i }));

    expect(registrar).not.toHaveBeenCalled();
    expect(screen.getByText(/Ingresa tu dirección de despacho/i)).toBeDefined();
  });

  it('exige una contraseña de al menos 6 caracteres', () => {
    const registrar = vi.fn();
    renderRegistro(registrar);
    completarFormulario();
    fireEvent.change(screen.getByLabelText('Contraseña:'), { target: { value: 'abc' } });
    fireEvent.change(screen.getByLabelText('Confirmar Contraseña:'), { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: /Registrarme/i }));

    expect(registrar).not.toHaveBeenCalled();
    expect(screen.getByText(/mínimo 6 caracteres/i)).toBeDefined();
  });

  it('exige nombre y apellidos con al menos 3 caracteres', () => {
    const registrar = vi.fn();
    renderRegistro(registrar);
    completarFormulario();
    fireEvent.change(screen.getByLabelText('Nombre:'), { target: { value: 'An' } });
    fireEvent.change(screen.getByLabelText('Apellidos:'), { target: { value: 'Ta' } });
    fireEvent.click(screen.getByRole('button', { name: /Registrarme/i }));

    expect(registrar).not.toHaveBeenCalled();
    expect(screen.getByText(/El nombre debe tener al menos 3 caracteres/i)).toBeDefined();
    expect(screen.getByText(/Los apellidos deben tener al menos 3 caracteres/i)).toBeDefined();
  });

  it('maneja un RUN demasiado corto sin romper la validación', () => {
    const registrar = vi.fn();
    renderRegistro(registrar);
    completarFormulario({ run: '1' });
    fireEvent.click(screen.getByRole('button', { name: /Registrarme/i }));

    expect(registrar).not.toHaveBeenCalled();
    expect(screen.getByText(/RUN válido/i)).toBeDefined();
  });

  it('muestra el mensaje del backend cuando el registro es rechazado', async () => {
    const registrar = vi.fn().mockResolvedValue({ exito: false, mensaje: 'El RUN ya está registrado.' });
    renderRegistro(registrar);
    completarFormulario();
    fireEvent.click(screen.getByRole('button', { name: /Registrarme/i }));

    await waitFor(() => expect(registrar).toHaveBeenCalled());
    expect(await screen.findByText('El RUN ya está registrado.')).toBeDefined();
  });
});
