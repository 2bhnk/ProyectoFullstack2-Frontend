import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useContext, useState } from 'react';
import { AuthContext, AuthProvider } from './AuthContext';
import { apiGet, apiPost, apiPut, apiDelete, CLAVE_SESION } from '../services/api';

// Se mockean solo las llamadas HTTP; leerSesion/guardarSesion usan localStorage real.
vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    apiGet: vi.fn(),
    apiPost: vi.fn(),
    apiPut: vi.fn(),
    apiDelete: vi.fn()
  };
});

const usuario = {
  id: 1,
  nombre: 'Ana',
  apellidos: 'Admin',
  run: '12345678-5',
  email: 'ana@machanstore.cl',
  direccion: 'Av. Test 1',
  rol: 'ADMIN'
};

const Sonda = () => {
  const {
    sesion,
    cargando,
    login,
    registrar,
    logout,
    crearUsuarioAdmin,
    editarUsuarioAdmin,
    eliminarUsuarioAdmin
  } = useContext(AuthContext);
  const [resultado, setResultado] = useState('');
  const [operacion, setOperacion] = useState('');

  const registrarConResultado = async () => {
    const res = await registrar({
      nombre: 'Benjamín',
      apellidos: 'Tapia',
      run: '18000001-1',
      email: 'benjamin@correo.cl',
      password: 'secreto1',
      direccion: 'Av. Providencia 1234'
    });
    setResultado(res.exito ? 'exito' : 'error');
  };

  return (
    <div>
      <span data-testid="sesion">{sesion ? sesion.nombre : cargando ? 'cargando' : 'sin-sesion'}</span>
      <span data-testid="resultado">{resultado}</span>
      <button
        onClick={async () => {
          const res = await login('ana@machanstore.cl', 'secreta1');
          setOperacion(res.exito ? 'login-ok' : `login-error:${res.mensaje}`);
        }}
      >
        Entrar
      </button>
      <button onClick={registrarConResultado}>Registrar</button>
      <button onClick={logout}>Salir</button>
      <button
        onClick={async () => {
          const res = await crearUsuarioAdmin({
            nombre: 'Nuevo',
            apellidos: 'User',
            run: '18000001-1',
            email: 'nuevo@machanstore.cl',
            password: 'secreto1',
            direccion: 'Av. Test 1',
            rol: 'cliente'
          });
          setOperacion(res.exito ? 'crear-ok' : `crear-error:${res.mensaje}`);
        }}
      >
        Crear usuario
      </button>
      <button
        onClick={async () => {
          const res = await editarUsuarioAdmin({
            id: 1,
            nombre: 'Ana Actualizada',
            apellidos: 'Admin Modificada',
            run: '12345678-5',
            email: 'ana@machanstore.cl',
            direccion: 'Nueva Dirección 1',
            rol: 'admin'
          });
          setOperacion(res.exito ? 'editar-sesion-ok' : `editar-error:${res.mensaje}`);
        }}
      >
        Editar sesión
      </button>
      <button
        onClick={async () => {
          const res = await editarUsuarioAdmin({ id: 2, nombre: 'Editado', email: 'e@machanstore.cl', rol: 'cliente' });
          setOperacion(res.exito ? 'editar-ok' : `editar-error:${res.mensaje}`);
        }}
      >
        Editar usuario
      </button>
      <button
        onClick={async () => {
          const res = await eliminarUsuarioAdmin(3);
          setOperacion(res.exito ? 'eliminar-ok' : `eliminar-error:${res.mensaje}`);
        }}
      >
        Eliminar usuario
      </button>
      <span data-testid="operacion">{operacion}</span>
    </div>
  );
};

const montar = () =>
  render(
    <AuthProvider>
      <Sonda />
    </AuthProvider>
  );

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  apiGet.mockResolvedValue([]);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('AuthContext', () => {
  it('guarda access token y refresh token al iniciar sesión', async () => {
    apiPost.mockResolvedValue({ token: 'acc-1', refreshToken: 'ref-1', usuario });
    montar();

    fireEvent.click(screen.getByText('Entrar'));

    await waitFor(() => expect(screen.getByTestId('sesion').textContent).toBe('Ana'));
    const guardada = JSON.parse(localStorage.getItem(CLAVE_SESION));
    expect(guardada).toEqual({ token: 'acc-1', refreshToken: 'ref-1' });
  });

  it('envía los datos personales completos al registrarse', async () => {
    apiPost.mockResolvedValue({ token: 'acc-2', refreshToken: 'ref-2', usuario });
    montar();

    fireEvent.click(screen.getByText('Registrar'));

    await waitFor(() =>
      expect(apiPost).toHaveBeenCalledWith('/api/v1/auth/registro', {
        nombre: 'Benjamín',
        apellidos: 'Tapia',
        run: '18000001-1',
        email: 'benjamin@correo.cl',
        password: 'secreto1',
        direccion: 'Av. Providencia 1234'
      })
    );
  });

  it('restaura la sesión con un access token válido', async () => {
    vi.stubEnv('MODE', 'development');
    localStorage.setItem(CLAVE_SESION, JSON.stringify({ token: 'acc-1', refreshToken: 'ref-1' }));
    apiGet.mockResolvedValue(usuario);

    montar();

    await waitFor(() => expect(screen.getByTestId('sesion').textContent).toBe('Ana'));
    expect(apiGet).toHaveBeenCalledWith('/api/v1/auth/me', 'acc-1');
  });

  it('renueva la sesión con el refresh token cuando el access token expiró', async () => {
    vi.stubEnv('MODE', 'development');
    localStorage.setItem(CLAVE_SESION, JSON.stringify({ token: 'acc-viejo', refreshToken: 'ref-viejo' }));
    apiGet.mockRejectedValue(new Error('401 token expirado'));
    apiPost.mockResolvedValue({
      token: 'acc-nuevo',
      refreshToken: 'ref-nuevo',
      usuario
    });

    montar();

    await waitFor(() => expect(screen.getByTestId('sesion').textContent).toBe('Ana'));
    expect(apiPost).toHaveBeenCalledWith('/api/v1/auth/refresh', { refreshToken: 'ref-viejo' });
    expect(JSON.parse(localStorage.getItem(CLAVE_SESION))).toEqual({
      token: 'acc-nuevo',
      refreshToken: 'ref-nuevo'
    });
  });

  it('cierra la sesión si el refresh token tampoco es válido', async () => {
    vi.stubEnv('MODE', 'development');
    localStorage.setItem(CLAVE_SESION, JSON.stringify({ token: 'acc-viejo', refreshToken: 'ref-viejo' }));
    apiGet.mockRejectedValue(new Error('401'));
    apiPost.mockRejectedValue(new Error('refresh inválido'));

    montar();

    await waitFor(() => expect(screen.getByTestId('sesion').textContent).toBe('sin-sesion'));
    expect(localStorage.getItem(CLAVE_SESION)).toBeNull();
  });

  it('informa el error cuando el registro falla', async () => {
    apiPost.mockRejectedValue(new Error('RUN duplicado'));
    montar();

    fireEvent.click(screen.getByText('Registrar'));

    await waitFor(() => expect(screen.getByTestId('resultado').textContent).toBe('error'));
  });

  it('cierra la sesión y limpia los tokens', async () => {
    apiPost.mockResolvedValue({ token: 'acc-1', refreshToken: 'ref-1', usuario });
    montar();

    fireEvent.click(screen.getByText('Entrar'));
    await waitFor(() => expect(screen.getByTestId('sesion').textContent).toBe('Ana'));

    fireEvent.click(screen.getByText('Salir'));
    await waitFor(() => expect(screen.getByTestId('sesion').textContent).toBe('sin-sesion'));
    expect(localStorage.getItem(CLAVE_SESION)).toBeNull();
  });

  it('ejecuta el CRUD de usuarios con el token de administrador', async () => {
    apiPost.mockImplementation((ruta) =>
      ruta === '/api/v1/auth/login'
        ? Promise.resolve({ token: 'acc-1', refreshToken: 'ref-1', usuario })
        : Promise.resolve({})
    );
    apiPut.mockResolvedValue({});
    apiDelete.mockResolvedValue(null);
    montar();

    fireEvent.click(screen.getByText('Entrar'));
    await waitFor(() => expect(screen.getByTestId('sesion').textContent).toBe('Ana'));

    fireEvent.click(screen.getByText('Crear usuario'));
    await waitFor(() =>
      expect(apiPost).toHaveBeenCalledWith(
        '/api/v1/usuarios',
        expect.objectContaining({
          nombre: 'Nuevo',
          run: '18000001-1',
          rol: 'CLIENTE'
        }),
        'acc-1'
      )
    );

    fireEvent.click(screen.getByText('Editar usuario'));
    await waitFor(() =>
      expect(apiPut).toHaveBeenCalledWith(
        '/api/v1/usuarios/2',
        expect.objectContaining({ nombre: 'Editado', rol: 'CLIENTE' }),
        'acc-1'
      )
    );

    fireEvent.click(screen.getByText('Eliminar usuario'));
    await waitFor(() => expect(apiDelete).toHaveBeenCalledWith('/api/v1/usuarios/3', 'acc-1'));
  });

  it('refresca los datos locales al editar la sesión activa', async () => {
    apiPost.mockResolvedValue({ token: 'acc-1', refreshToken: 'ref-1', usuario });
    apiPut.mockResolvedValue({});
    montar();

    fireEvent.click(screen.getByText('Entrar'));
    await waitFor(() => expect(screen.getByTestId('sesion').textContent).toBe('Ana'));

    fireEvent.click(screen.getByText('Editar sesión'));

    await waitFor(() => expect(screen.getByTestId('sesion').textContent).toBe('Ana Actualizada'));
    expect(apiPut).toHaveBeenCalledWith(
      '/api/v1/usuarios/1',
      expect.objectContaining({ nombre: 'Ana Actualizada', apellidos: 'Admin Modificada', rol: 'ADMIN' }),
      'acc-1'
    );
  });

  it('informa el error cuando la edición de un usuario falla', async () => {
    apiPost.mockResolvedValue({ token: 'acc-1', refreshToken: 'ref-1', usuario });
    apiPut.mockRejectedValue(new Error('RUN duplicado'));
    montar();

    fireEvent.click(screen.getByText('Entrar'));
    await waitFor(() => expect(screen.getByTestId('sesion').textContent).toBe('Ana'));

    fireEvent.click(screen.getByText('Editar usuario'));

    await waitFor(() =>
      expect(screen.getByTestId('operacion').textContent).toBe('editar-error:RUN duplicado')
    );
  });

  it('informa el error cuando la eliminación de un usuario falla', async () => {
    apiPost.mockResolvedValue({ token: 'acc-1', refreshToken: 'ref-1', usuario });
    apiDelete.mockRejectedValue(new Error('El usuario tiene boletas registradas'));
    montar();

    fireEvent.click(screen.getByText('Entrar'));
    await waitFor(() => expect(screen.getByTestId('sesion').textContent).toBe('Ana'));

    fireEvent.click(screen.getByText('Eliminar usuario'));

    await waitFor(() =>
      expect(screen.getByTestId('operacion').textContent).toBe(
        'eliminar-error:El usuario tiene boletas registradas'
      )
    );
  });

  it('informa credenciales incorrectas cuando el login falla', async () => {
    apiPost.mockRejectedValue(new Error('401 Credenciales inválidas'));
    montar();

    fireEvent.click(screen.getByText('Entrar'));

    await waitFor(() =>
      expect(screen.getByTestId('operacion').textContent).toBe('login-error:401 Credenciales inválidas')
    );
    expect(screen.getByTestId('sesion').textContent).toBe('sin-sesion');
    expect(localStorage.getItem(CLAVE_SESION)).toBeNull();
  });

  it('informa el error cuando la creación de un usuario es rechazada', async () => {
    apiPost.mockResolvedValue({ token: 'acc-1', refreshToken: 'ref-1', usuario });
    montar();

    fireEvent.click(screen.getByText('Entrar'));
    await waitFor(() => expect(screen.getByTestId('sesion').textContent).toBe('Ana'));

    apiPost.mockRejectedValue(new Error('Correo ya registrado'));
    fireEvent.click(screen.getByText('Crear usuario'));

    await waitFor(() =>
      expect(screen.getByTestId('operacion').textContent).toBe('crear-error:Correo ya registrado')
    );
  });
});
