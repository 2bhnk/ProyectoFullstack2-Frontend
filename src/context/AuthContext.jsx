import { createContext, useState, useEffect, useContext } from 'react';
import { CartContext } from './CartContext';
import {
  apiGet,
  apiPost,
  apiPut,
  apiDelete,
  leerSesion,
  guardarSesion,
  borrarSesion
} from '../services/api';

export const AuthContext = createContext();

/** Normaliza el rol del backend (ADMIN) a minúsculas ('admin') para el frontend. */
const rolFrontend = (rol) => (rol || '').toLowerCase();

/**
 * Guarda en localStorage el par de tokens devuelto por el backend.
 * La sesión persistida NUNCA guarda la contraseña, solo token + refreshToken.
 */
const persistirTokens = (respuesta) => {
  guardarSesion({
    token: respuesta.token,
    refreshToken: respuesta.refreshToken
  });
};

export const AuthProvider = ({ children }) => {
  const cart = useContext(CartContext);
  const mostrarNotificacion = cart?.mostrarNotificacion;

  const [sesion, setSesion] = useState(null);
  const [usuarios, setUsuarios] = useState([]);
  // Solo hay "cargando" si existe una sesión guardada que restaurar desde el backend
  const [cargando, setCargando] = useState(() => {
    const guardada = leerSesion();
    return Boolean(guardada?.token) && import.meta.env.MODE !== 'test';
  });

  const notificar = (mensaje, tipo = 'success') => {
    if (mostrarNotificacion) mostrarNotificacion(mensaje, tipo);
  };

  // ---------- Gestión de usuarios (solo ADMIN, vía API) ----------

  const cargarUsuarios = async (token) => {
    try {
      const lista = await apiGet('/api/v1/usuarios', token);
      setUsuarios((lista || []).map((u) => ({ ...u, rol: rolFrontend(u.rol) })));
    } catch {
      // Sin permisos o sin conexión: se mantiene la lista actual
    }
  };

  // ---------- Restauración de sesión al cargar/recargar la página ----------

  useEffect(() => {
    const guardada = leerSesion();
    if (!guardada?.token || import.meta.env.MODE === 'test') return;

    (async () => {
      try {
        // 1) Validar el access token con el backend
        const usuario = await apiGet('/api/v1/auth/me', guardada.token);
        const normalizado = { ...usuario, rol: rolFrontend(usuario.rol) };
        setSesion(normalizado);
        if (normalizado.rol === 'admin') await cargarUsuarios(guardada.token);
      } catch {
        // 2) Access token expirado: renovar con el refresh token (endpoint público)
        try {
          if (!guardada.refreshToken) throw new Error('Sin refresh token');
          const renovado = await apiPost('/api/v1/auth/refresh', {
            refreshToken: guardada.refreshToken
          });
          persistirTokens(renovado);
          const normalizado = { ...renovado.usuario, rol: rolFrontend(renovado.usuario.rol) };
          setSesion(normalizado);
          if (normalizado.rol === 'admin') await cargarUsuarios(renovado.token);
        } catch {
          // 3) Ya no es válido: cerrar sesión
          borrarSesion();
          setSesion(null);
        }
      } finally {
        setCargando(false);
      }
    })();
  }, []);

  // ---------- Sesión expirada mientras se usaba la app ----------
  // api.js limpia localStorage cuando el refresh también falla y dispara este
  // evento; aquí se refleja en React: se borra la sesión y se avisa al usuario.

  useEffect(() => {
    const expirarSesion = () => {
      setSesion(null);
      setUsuarios([]);
      notificar('Tu sesión expiró. Inicia sesión nuevamente.', 'danger');
    };
    window.addEventListener('machan:sesion-expirada', expirarSesion);
    return () => window.removeEventListener('machan:sesion-expirada', expirarSesion);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- Autenticación ----------

  const login = async (email, password) => {
    try {
      const respuesta = await apiPost('/api/v1/auth/login', { email, password });
      persistirTokens(respuesta);
      const usuario = { ...respuesta.usuario, rol: rolFrontend(respuesta.usuario.rol) };
      setSesion(usuario);
      if (usuario.rol === 'admin') await cargarUsuarios(respuesta.token);
      notificar(`¡Bienvenido de nuevo, ${usuario.nombre}!`, 'success');
      return { exito: true, usuario };
    } catch (error) {
      notificar('Credenciales incorrectas.', 'danger');
      return {
        exito: false,
        mensaje: error.message || 'Correo o contraseña incorrectos. Intenta nuevamente.'
      };
    }
  };

  /**
   * Registra un cliente con los datos personales exigidos:
   * nombre, apellidos, RUN, correo, contraseña y dirección.
   */
  const registrar = async ({ nombre, apellidos, run, email, password, direccion }) => {
    try {
      await apiPost('/api/v1/auth/registro', {
        nombre,
        apellidos,
        run,
        email,
        password,
        direccion
      });
      notificar('¡Cuenta creada con éxito!', 'success');
      return { exito: true };
    } catch (error) {
      return { exito: false, mensaje: error.message || 'No se pudo crear la cuenta.' };
    }
  };

  const logout = () => {
    borrarSesion();
    setSesion(null);
    setUsuarios([]);
    notificar('Sesión cerrada correctamente.', 'info');
  };

  const token = () => leerSesion()?.token;

  // ---------- Gestión de usuarios (panel Admin) ----------

  const crearUsuarioAdmin = async ({ nombre, apellidos, run, email, password, direccion, rol }) => {
    try {
      await apiPost(
        '/api/v1/usuarios',
        {
          nombre,
          apellidos: apellidos || null,
          run: run || null,
          email,
          password,
          direccion: direccion || null,
          rol: (rol || 'cliente').toUpperCase()
        },
        token()
      );
      await cargarUsuarios(token());
      return { exito: true, mensaje: `Usuario "${nombre}" creado con éxito.` };
    } catch (error) {
      return { exito: false, mensaje: error.message };
    }
  };

  const editarUsuarioAdmin = async ({ id, nombre, apellidos, run, email, password, direccion, rol }) => {
    try {
      const body = {
        nombre,
        apellidos: apellidos || null,
        run: run || null,
        email,
        direccion: direccion || null,
        rol: (rol || 'cliente').toUpperCase()
      };
      if (password && password.trim() !== '') body.password = password;
      await apiPut(`/api/v1/usuarios/${id}`, body, token());
      await cargarUsuarios(token());

      // Si el usuario editado es la sesión activa, refrescar los datos locales
      if (sesion && sesion.id === id) {
        setSesion((prev) => ({
          ...prev,
          nombre: nombre.trim(),
          apellidos: apellidos || prev?.apellidos,
          run: run || prev?.run,
          email: email.trim(),
          direccion: direccion || prev?.direccion,
          rol: rolFrontend(rol)
        }));
      }
      return { exito: true, mensaje: `Usuario "${nombre}" modificado exitosamente.` };
    } catch (error) {
      return { exito: false, mensaje: error.message };
    }
  };

  const eliminarUsuarioAdmin = async (id) => {
    try {
      await apiDelete(`/api/v1/usuarios/${id}`, token());
      await cargarUsuarios(token());
      notificar('Usuario eliminado correctamente.', 'danger');
      return { exito: true };
    } catch (error) {
      notificar(error.message, 'danger');
      return { exito: false, mensaje: error.message };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        usuarios,
        sesion,
        cargando,
        token,
        login,
        registrar,
        logout,
        crearUsuarioAdmin,
        editarUsuarioAdmin,
        eliminarUsuarioAdmin
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
