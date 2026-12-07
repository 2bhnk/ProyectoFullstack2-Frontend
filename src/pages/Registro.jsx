import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

/** Limpia puntos/espacios y deja el RUN en formato 12345678-9. */
const normalizarRun = (valor) => {
  const limpio = (valor || '').replace(/[.\s]/g, '').toUpperCase();
  if (limpio.includes('-')) return limpio;
  if (limpio.length < 2) return limpio;
  return `${limpio.slice(0, -1)}-${limpio.slice(-1)}`;
};

/** Valida formato y dígito verificador del RUN chileno (módulo 11). */
const runValido = (valor) => {
  const run = normalizarRun(valor);
  if (!/^\d{7,8}-[\dK]$/.test(run)) return false;

  const [cuerpo, dv] = run.split('-');
  let suma = 0;
  let factor = 2;
  let numero = parseInt(cuerpo, 10);
  while (numero > 0) {
    suma += (numero % 10) * factor;
    numero = Math.floor(numero / 10);
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = 11 - (suma % 11);
  const esperado = resto === 11 ? '0' : resto === 10 ? 'K' : String(resto);
  return dv === esperado;
};

export const Registro = () => {
  const { usuarios, registrar } = useContext(AuthContext);
  const navigate = useNavigate();

  const [nombre, setNombre] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [run, setRun] = useState('');
  const [email, setEmail] = useState('');
  const [direccion, setDireccion] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [errores, setErrores] = useState({});
  const [exito, setExito] = useState('');

  const validarFormulario = () => {
    const nuevosErrores = {};
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (nombre.trim().length < 3) {
      nuevosErrores.nombre = 'El nombre debe tener al menos 3 caracteres.';
    }

    if (apellidos.trim().length < 3) {
      nuevosErrores.apellidos = 'Los apellidos deben tener al menos 3 caracteres.';
    }

    if (!runValido(run)) {
      nuevosErrores.run = 'Ingresa un RUN válido con dígito verificador (ej: 12345678-9).';
    }

    if (!regexEmail.test(email.trim())) {
      nuevosErrores.email = 'Ingresa un correo electrónico válido.';
    } else if (usuarios.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      nuevosErrores.email = 'Este correo ya se encuentra registrado.';
    }

    if (direccion.trim().length < 5) {
      nuevosErrores.direccion = 'Ingresa tu dirección de despacho (calle y número).';
    }

    if (password.length < 6) {
      nuevosErrores.password = 'La contraseña debe tener mínimo 6 caracteres.';
    }

    if (password2 !== password || password2 === '') {
      nuevosErrores.password2 = 'Las contraseñas no coinciden.';
    }

    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validarFormulario()) return;

    const resultado = await registrar({
      nombre: nombre.trim(),
      apellidos: apellidos.trim(),
      run: normalizarRun(run),
      email: email.trim(),
      password,
      direccion: direccion.trim()
    });

    if (resultado.exito) {
      setExito('¡Cuenta creada con éxito! Redirigiendo a Iniciar Sesión...');
      setNombre('');
      setApellidos('');
      setRun('');
      setEmail('');
      setDireccion('');
      setPassword('');
      setPassword2('');
      setTimeout(() => {
        navigate('/login');
      }, 1400);
    } else {
      setErrores({ email: resultado.mensaje });
    }
  };

  return (
    <main className="container my-5" style={{ maxWidth: '560px' }}>
      <div className="bg-white p-4 rounded shadow-sm border">
        <h1 className="text-center mb-2 fw-bold fs-2">✨ Crear Cuenta ✨</h1>
        <p className="text-center text-muted small mb-4">
          Únete a MachanStore para gestionar tus pedidos y obtener descuentos.
        </p>

        <form id="formRegistro" onSubmit={handleSubmit} noValidate style={{ padding: 0, border: 'none', boxShadow: 'none' }}>
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label htmlFor="regNombre" className="form-label fw-bold">
                Nombre:
              </label>
              <input
                type="text"
                id="regNombre"
                className={`form-control ${errores.nombre ? 'is-invalid' : ''}`}
                placeholder="Ej: Javier"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />
              {errores.nombre && <small className="text-danger d-block mt-1">{errores.nombre}</small>}
            </div>

            <div className="col-12 col-md-6">
              <label htmlFor="regApellidos" className="form-label fw-bold">
                Apellidos:
              </label>
              <input
                type="text"
                id="regApellidos"
                className={`form-control ${errores.apellidos ? 'is-invalid' : ''}`}
                placeholder="Ej: Tapia Soto"
                value={apellidos}
                onChange={(e) => setApellidos(e.target.value)}
              />
              {errores.apellidos && <small className="text-danger d-block mt-1">{errores.apellidos}</small>}
            </div>

            <div className="col-12 col-md-6">
              <label htmlFor="regRun" className="form-label fw-bold">
                RUN:
              </label>
              <input
                type="text"
                id="regRun"
                className={`form-control ${errores.run ? 'is-invalid' : ''}`}
                placeholder="Ej: 12345678-9"
                value={run}
                onChange={(e) => setRun(e.target.value)}
              />
              {errores.run && <small className="text-danger d-block mt-1">{errores.run}</small>}
            </div>

            <div className="col-12 col-md-6">
              <label htmlFor="regEmail" className="form-label fw-bold">
                Correo Electrónico:
              </label>
              <input
                type="email"
                id="regEmail"
                className={`form-control ${errores.email ? 'is-invalid' : ''}`}
                placeholder="usuario@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errores.email && <small className="text-danger d-block mt-1">{errores.email}</small>}
            </div>

            <div className="col-12">
              <label htmlFor="regDireccion" className="form-label fw-bold">
                Dirección de despacho:
              </label>
              <input
                type="text"
                id="regDireccion"
                className={`form-control ${errores.direccion ? 'is-invalid' : ''}`}
                placeholder="Ej: Av. Providencia 1234, Santiago"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
              />
              {errores.direccion && <small className="text-danger d-block mt-1">{errores.direccion}</small>}
            </div>

            <div className="col-12 col-md-6">
              <label htmlFor="regPassword" className="form-label fw-bold">
                Contraseña:
              </label>
              <input
                type="password"
                id="regPassword"
                className={`form-control ${errores.password ? 'is-invalid' : ''}`}
                placeholder="Mínimo 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {errores.password && <small className="text-danger d-block mt-1">{errores.password}</small>}
            </div>

            <div className="col-12 col-md-6">
              <label htmlFor="regPassword2" className="form-label fw-bold">
                Confirmar Contraseña:
              </label>
              <input
                type="password"
                id="regPassword2"
                className={`form-control ${errores.password2 ? 'is-invalid' : ''}`}
                placeholder="Repite tu contraseña"
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
              />
              {errores.password2 && <small className="text-danger d-block mt-1">{errores.password2}</small>}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary w-100 py-2 mt-4 fw-bold"
            style={{ backgroundColor: '#5b4b7a', border: 'none' }}
          >
            Registrarme
          </button>

          {exito && <div className="alert alert-success mt-3 text-center py-2 small">{exito}</div>}
        </form>

        <div className="text-center mt-3 small">
          ¿Ya tienes una cuenta?{' '}
          <Link to="/login" className="fw-bold" style={{ color: '#5b4b7a' }}>
            Inicia sesión aquí
          </Link>
        </div>
      </div>
    </main>
  );
};
