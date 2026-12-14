/**
 * Cliente HTTP de la API Machan Store (fetch).
 * Base URL configurable con VITE_API_URL (por defecto el backend local).
 *
 * Si una petición autenticada responde 401 (access token expirado), el cliente
 * renueva la sesión con el refresh token y reintenta UNA sola vez la misma
 * petición con el token nuevo. Si la renovación falla, se limpia la sesión y
 * se avisa a la app con el evento EVENTO_SESION_EXPIRADA.
 */
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8067';

/** Clave de localStorage para la sesión (token + usuario). */
export const CLAVE_SESION = 'machan_sesion_activa';

/** Evento que se dispara cuando la sesión ya no es recuperable (refresh inválido). */
export const EVENTO_SESION_EXPIRADA = 'machan:sesion-expirada';

/** Promesa única de renovación: varios 401 simultáneos generan UN solo refresh. */
let renovacionEnCurso = null;

async function pedir(ruta, { method = 'GET', body, token, yaRenovado = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error(`No se pudo conectar con el servidor (${API_URL}). Verifica que el backend esté activo.`);
  }

  if (respuesta.status === 204) return null;

  let datos = null;
  try {
    datos = await respuesta.json();
  } catch {
    // Respuesta sin cuerpo JSON
  }

  if (!respuesta.ok) {
    // 401 con token válido → renovar sesión y reintentar (solo una vez)
    const esRutaDeAuth = ruta.startsWith('/api/v1/auth/');
    if (respuesta.status === 401 && token && !yaRenovado && !esRutaDeAuth) {
      try {
        const nuevoToken = await renovarSesion();
        return await pedir(ruta, { method, body, token: nuevoToken, yaRenovado: true });
      } catch {
        // Refresh también inválido: la sesión murió
        borrarSesion();
        window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
      }
    }
    throw new Error(datos?.mensaje || `Error ${respuesta.status}: no se pudo completar la operación.`);
  }
  return datos;
}

/**
 * Renueva la sesión usando el refresh token guardado en localStorage.
 * Guarda el par nuevo (access + refresh rotado) y devuelve el access token.
 * Es single-flight: si llegan varios 401 al mismo tiempo, todos comparten
 * la misma renovación en curso en vez de disparar varios refresh.
 */
function renovarSesion() {
  if (!renovacionEnCurso) {
    renovacionEnCurso = (async () => {
      const guardada = leerSesion();
      if (!guardada?.refreshToken) {
        throw new Error('No hay refresh token para renovar la sesión.');
      }
      const renovada = await pedir('/api/v1/auth/refresh', {
        method: 'POST',
        body: { refreshToken: guardada.refreshToken }
      });
      guardarSesion({ token: renovada.token, refreshToken: renovada.refreshToken });
      return renovada.token;
    })().finally(() => {
      renovacionEnCurso = null;
    });
  }
  return renovacionEnCurso;
}

export const apiGet = (ruta, token) => pedir(ruta, { token });
export const apiPost = (ruta, body, token) => pedir(ruta, { method: 'POST', body, token });
export const apiPut = (ruta, body, token) => pedir(ruta, { method: 'PUT', body, token });
export const apiPatch = (ruta, body, token) => pedir(ruta, { method: 'PATCH', body, token });
export const apiDelete = (ruta, token) => pedir(ruta, { method: 'DELETE', token });

// ---------- Persistencia de sesión (sobrevive a recargas de página) ----------

export function leerSesion() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_SESION)) || null;
  } catch {
    return null;
  }
}

export function guardarSesion(sesion) {
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
}

export function borrarSesion() {
  localStorage.removeItem(CLAVE_SESION);
}

export { API_URL };
