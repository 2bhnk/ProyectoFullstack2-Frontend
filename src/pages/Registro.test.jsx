import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Registro } from './Registro';

const renderRegistro = (registrar) => {
  render(
    <AuthContext.Provider value={{ usuarios: [], registrar }}>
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
});
