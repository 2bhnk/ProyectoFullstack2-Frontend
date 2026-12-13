import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  apiGet,
  apiPost,
  guardarSesion,
  leerSesion,
  CLAVE_SESION,
  EVENTO_SESION_EXPIRADA
} from './api';

const ok = (datos) => ({ ok: true, status: 200, json: async () => datos });
const fallo = (status, datos) => ({ ok: false, status, json: async () => datos });

describe('renovación automática de sesión ante 401', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renueva con el refresh token y reintenta la petición con el token nuevo', async () => {
    guardarSesion({ token: 'access-viejo', refreshToken: 'refresh-bueno' });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(fallo(401, { mensaje: 'Token expirado' }))
      .mockResolvedValueOnce(
        ok({ token: 'access-nuevo', refreshToken: 'refresh-rotado' })
      )
      .mockResolvedValueOnce(ok({ id: 1, nombre: 'Cliente' }));
    vi.stubGlobal('fetch', fetchMock);

    const datos = await apiGet('/api/v1/usuarios/1', 'access-viejo');

    // 1) petición original (401) → 2) refresh → 3) reintento
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0][0]).toContain('/api/v1/usuarios/1');

    // El refresh envía el refresh token guardado
    const [, initRefresh] = fetchMock.mock.calls[1];
    expect(initRefresh.body).toContain('refresh-bueno');

    // El reintento usa el access token recién renovado
    const [, initReintento] = fetchMock.mock.calls[2];
    expect(initReintento.headers.Authorization).toBe('Bearer access-nuevo');

    // localStorage queda con el par renovado (rotación incluida)
    expect(datos).toEqual({ id: 1, nombre: 'Cliente' });
    const guardada = leerSesion();
    expect(guardada.token).toBe('access-nuevo');
    expect(guardada.refreshToken).toBe('refresh-rotado');
  });

  it('si el refresh también falla, limpia la sesión y avisa con el evento', async () => {
    guardarSesion({ token: 'access-viejo', refreshToken: 'refresh-malo' });
    const expirada = vi.fn();
    window.addEventListener(EVENTO_SESION_EXPIRADA, expirada);

    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(fallo(401, { mensaje: 'Token expirado' }))
        .mockResolvedValueOnce(fallo(401, { mensaje: 'Refresh token inválido' }))
    );

    await expect(apiGet('/api/v1/pedidos', 'access-viejo')).rejects.toThrow(
      'Token expirado'
    );

    expect(localStorage.getItem(CLAVE_SESION)).toBeNull();
    expect(expirada).toHaveBeenCalledTimes(1);

    window.removeEventListener(EVENTO_SESION_EXPIRADA, expirada);
  });

  it('no intenta renovar en rutas de autenticación (login con credenciales malas)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(fallo(401, { mensaje: 'Credenciales incorrectas' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      apiPost('/api/v1/auth/login', { email: 'x@y.cl', password: 'mala' })
    ).rejects.toThrow('Credenciales incorrectas');

    // Solo el login: sin llamada al refresh ni reintento
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain('/api/v1/auth/login');
  });

  it('sin refresh token guardado, falla sin reintentar y borra la sesión', async () => {
    guardarSesion({ token: 'access-viejo' }); // sin refreshToken
    const expirada = vi.fn();
    window.addEventListener(EVENTO_SESION_EXPIRADA, expirada);

    const fetchMock = vi.fn().mockResolvedValue(fallo(401, { mensaje: 'Token expirado' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiGet('/api/v1/pedidos', 'access-viejo')).rejects.toThrow('Token expirado');

    expect(fetchMock).toHaveBeenCalledTimes(1); // sin refresh ni reintento
    expect(localStorage.getItem(CLAVE_SESION)).toBeNull();
    expect(expirada).toHaveBeenCalledTimes(1);

    window.removeEventListener(EVENTO_SESION_EXPIRADA, expirada);
  });
});
