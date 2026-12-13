import { useContext, useState } from 'react';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';

const PRODUCTO_VACIO = {
  id: '',
  nombre: '',
  nombreCorto: '',
  precio: '',
  stock: '',
  imagen: '',
  distribuidor: '',
  categoriaId: '',
  descripcion: ''
};

const USUARIO_VACIO = {
  nombre: '',
  apellidos: '',
  run: '',
  email: '',
  password: '',
  direccion: '',
  rol: 'cliente'
};

export const Admin = () => {
  const {
    inventario,
    actualizarStockAdmin,
    restablecerInventario,
    crearProductoAdmin,
    editarProductoAdmin,
    eliminarProductoAdmin,
    mostrarNotificacion
  } = useContext(CartContext);
  const { usuarios, sesion, crearUsuarioAdmin, editarUsuarioAdmin, eliminarUsuarioAdmin } =
    useContext(AuthContext);

  const [tabActiva, setTabActiva] = useState('inventario');
  const [stocksTemp, setStocksTemp] = useState({});
  const [alertaAdmin, setAlertaAdmin] = useState(null);

  // Estados para modales de Usuarios
  const [mostrarModalNuevo, setMostrarModalNuevo] = useState(false);
  const [nuevoUser, setNuevoUser] = useState(USUARIO_VACIO);
  const [usuarioEditando, setUsuarioEditando] = useState(null);

  // Estados para modales de Productos (CRUD)
  const [productoEditando, setProductoEditando] = useState(null);
  const [guardandoProducto, setGuardandoProducto] = useState(false);

  // Sincroniza los campos de stock cuando cambia el inventario (patrón React:
  // ajustar estado durante el render en lugar de un efecto con setState)
  const [inventarioPrev, setInventarioPrev] = useState(inventario);
  if (inventario !== inventarioPrev) {
    setInventarioPrev(inventario);
    const inicial = {};
    inventario.forEach((p) => {
      inicial[p.id] = p.stock;
    });
    setStocksTemp(inicial);
  }

  const lanzarAlertaLocal = (texto, tipo = 'success') => {
    setAlertaAdmin({ texto, tipo });
    mostrarNotificacion(texto, tipo);
    setTimeout(() => setAlertaAdmin(null), 3500);
  };

  const formatearPesos = (monto) =>
    new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', minimumFractionDigits: 0 }).format(
      monto || 0
    );

  // Estadísticas Inventario
  const totalFiguras = inventario.length;
  const stockCritico = inventario.filter((p) => p.stock > 0 && p.stock <= 3).length;
  const agotados = inventario.filter((p) => p.stock <= 0).length;

  // Estadísticas Usuarios
  const totalUsuarios = usuarios.length;
  const totalAdmins = usuarios.filter((u) => u.rol === 'admin').length;
  const totalClientes = usuarios.filter((u) => u.rol !== 'admin').length;

  // Categorías existentes para el formulario de productos (id -> nombre)
  const categorias = Array.from(
    new Map(
      inventario
        .filter((p) => p.categoriaId && p.categoria)
        .map((p) => [String(p.categoriaId), p.categoria])
    ).entries()
  );

  const handleGuardarStock = async (prod) => {
    const valor = Math.max(0, parseInt(stocksTemp[prod.id], 10) || 0);
    const res = await actualizarStockAdmin(prod.id, valor);
    if (res?.exito) {
      lanzarAlertaLocal(
        `✓ Stock de "${prod.nombreCorto || prod.nombre}" actualizado a ${valor} unidades.`,
        'success'
      );
    } else {
      lanzarAlertaLocal(res?.mensaje || 'No fue posible actualizar el stock.', 'danger');
    }
  };

  const handleRestablecer = async () => {
    const res = await restablecerInventario();
    if (res?.exito) {
      lanzarAlertaLocal('Inventario restablecido a los valores por defecto.', 'info');
    } else {
      lanzarAlertaLocal(res?.mensaje || 'No fue posible restablecer el inventario.', 'danger');
    }
  };

  // ---------- Usuarios ----------

  const handleSubmitNuevoUsuario = async (e) => {
    e.preventDefault();
    const res = await crearUsuarioAdmin(nuevoUser);
    if (!res.exito) {
      lanzarAlertaLocal(res.mensaje, 'danger');
      return;
    }
    setNuevoUser(USUARIO_VACIO);
    setMostrarModalNuevo(false);
    lanzarAlertaLocal(`✓ ${res.mensaje}`, 'success');
  };

  const handleSubmitEditarUsuario = async (e) => {
    e.preventDefault();
    const res = await editarUsuarioAdmin(usuarioEditando);
    if (!res.exito) {
      lanzarAlertaLocal(res.mensaje, 'danger');
      return;
    }
    setUsuarioEditando(null);
    lanzarAlertaLocal(`✓ ${res.mensaje}`, 'success');
  };

  // ---------- Productos (CRUD) ----------

  const abrirNuevoProducto = () => {
    setProductoEditando({ ...PRODUCTO_VACIO, esNuevo: true });
  };

  const abrirEditarProducto = (prod) => {
    setProductoEditando({
      id: prod.id,
      nombre: prod.nombre || '',
      nombreCorto: prod.nombreCorto || '',
      precio: prod.precio ?? '',
      stock: prod.stock ?? '',
      imagen: prod.imagen || '',
      distribuidor: prod.distribuidor || '',
      categoriaId: prod.categoriaId ? String(prod.categoriaId) : '',
      descripcion: prod.descripcion || '',
      esNuevo: false
    });
  };

  const handleSubmitProducto = async (e) => {
    e.preventDefault();
    if (!productoEditando) return;

    const form = productoEditando;
    if (!form.nombre.trim()) {
      lanzarAlertaLocal('El nombre del producto es obligatorio.', 'danger');
      return;
    }
    if (form.esNuevo && !/^[a-z0-9-]+$/.test(form.id.trim())) {
      lanzarAlertaLocal('El identificador debe usar minúsculas, números y guiones (ej: figura-test).', 'danger');
      return;
    }

    const body = {
      nombre: form.nombre.trim(),
      nombreCorto: form.nombreCorto.trim() || null,
      precio: Math.max(0, parseInt(form.precio, 10) || 0),
      stock: Math.max(0, parseInt(form.stock, 10) || 0),
      imagen: form.imagen.trim() || null,
      distribuidor: form.distribuidor.trim() || null,
      categoriaId: form.categoriaId ? Number(form.categoriaId) : null,
      descripcion: form.descripcion.trim() || null
    };

    setGuardandoProducto(true);
    const res = form.esNuevo
      ? await crearProductoAdmin({ ...body, id: form.id.trim() })
      : await editarProductoAdmin(form.id, body);
    setGuardandoProducto(false);

    if (!res.exito) {
      lanzarAlertaLocal(res.mensaje, 'danger');
      return;
    }
    setProductoEditando(null);
    lanzarAlertaLocal(`✓ ${res.mensaje}`, 'success');
  };

  const handleEliminarProducto = async (prod) => {
    const confirmado =
      typeof window === 'undefined' || typeof window.confirm !== 'function'
        ? true
        : window.confirm(
            `¿Eliminar "${prod.nombreCorto || prod.nombre}"? Esta acción no se puede deshacer.`
          );
    if (!confirmado) return;

    const res = await eliminarProductoAdmin(prod.id);
    if (!res.exito) {
      lanzarAlertaLocal(res.mensaje, 'danger');
      return;
    }
    lanzarAlertaLocal(`✓ ${res.mensaje}`, 'success');
  };

  return (
    <main className="container my-5 flex-grow-1">
      <header className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h1 className="fw-bold mb-1 fs-3">⚙️ Panel de Administración</h1>
          <p className="text-muted small mb-0">
            Sesión activa: <strong>{sesion ? sesion.nombre : 'Administrador'}</strong>
          </p>
        </div>

        {/* Pestañas de navegación */}
        <nav className="d-flex flex-wrap gap-2" id="adminTabs" aria-label="Secciones del panel de administración">
          <button
            type="button"
            className={`btn fw-bold ${tabActiva === 'inventario' ? 'text-white' : 'btn-outline-secondary'}`}
            style={tabActiva === 'inventario' ? { backgroundColor: '#5b4b7a' } : {}}
            aria-current={tabActiva === 'inventario' ? 'page' : undefined}
            onClick={() => setTabActiva('inventario')}
          >
            📦 Inventario y Stock
          </button>
          <button
            type="button"
            className={`btn fw-bold ${tabActiva === 'productos' ? 'text-white' : 'btn-outline-secondary'}`}
            style={tabActiva === 'productos' ? { backgroundColor: '#5b4b7a' } : {}}
            aria-current={tabActiva === 'productos' ? 'page' : undefined}
            onClick={() => setTabActiva('productos')}
          >
            🗂️ Productos (CRUD)
          </button>
          <button
            type="button"
            className={`btn fw-bold ${tabActiva === 'usuarios' ? 'text-white' : 'btn-outline-secondary'}`}
            style={tabActiva === 'usuarios' ? { backgroundColor: '#5b4b7a' } : {}}
            aria-current={tabActiva === 'usuarios' ? 'page' : undefined}
            onClick={() => setTabActiva('usuarios')}
          >
            👥 Gestión de Usuarios
          </button>
        </nav>
      </header>

      {alertaAdmin && (
        <div className={`alert alert-${alertaAdmin.tipo} alert-dismissible fade show`} role="alert">
          <span>{alertaAdmin.texto}</span>
          <button type="button" className="btn-close" onClick={() => setAlertaAdmin(null)}></button>
        </div>
      )}

      {/* TAB 1: INVENTARIO Y STOCK */}
      {tabActiva === 'inventario' && (
        <section aria-labelledby="titulo-inventario">
          <h2 id="titulo-inventario" className="visually-hidden">Inventario y stock</h2>
          <div className="row g-3 mb-4 text-center">
            <div className="col-12 col-md-4">
              <div className="bg-white p-3 rounded border shadow-sm">
                <span className="text-muted small d-block">Total Figuras en Catálogo</span>
                <span className="fs-3 fw-bold" style={{ color: '#5b4b7a' }}>{totalFiguras}</span>
              </div>
            </div>
            <div className="col-12 col-md-4">
              <div className="bg-white p-3 rounded border shadow-sm">
                <span className="text-muted small d-block">Stock Crítico (≤ 3 unidades)</span>
                <span className="fs-3 fw-bold text-warning">{stockCritico}</span>
              </div>
            </div>
            <div className="col-12 col-md-4">
              <div className="bg-white p-3 rounded border shadow-sm">
                <span className="text-muted small d-block">Productos Agotados</span>
                <span className="fs-3 fw-bold text-danger">{agotados}</span>
              </div>
            </div>
          </div>

          <div className="d-flex justify-content-between align-items-center mb-3">
            <h3 className="h5 fw-bold m-0">Control de Existencias</h3>
            <button type="button" className="btn btn-sm btn-outline-danger fw-semibold" onClick={handleRestablecer}>
              🔄 Restablecer Inventario Base
            </button>
          </div>

          <div className="table-responsive bg-white rounded shadow-sm border">
            <table className="table table-hover align-middle mb-0">
              <caption className="visually-hidden">Existencias por producto</caption>
              <thead className="table-light">
                <tr>
                  <th scope="col">Figura</th>
                  <th scope="col" className="text-center">Precio</th>
                  <th scope="col" className="text-center">Stock</th>
                  <th scope="col" className="text-center">Estado</th>
                  <th scope="col" className="text-center">Acción</th>
                </tr>
              </thead>
              <tbody>
                {inventario.map((prod) => {
                  const esAgotado = prod.stock <= 0;
                  const esCritico = prod.stock > 0 && prod.stock <= 3;

                  return (
                    <tr key={prod.id}>
                      <td>
                        <div className="d-flex align-items-center">
                          <img
                            src={prod.imagen}
                            alt={prod.nombre}
                            style={{ width: '50px', height: '50px', objectFit: 'contain', backgroundColor: '#f8f9fa' }}
                            className="me-3 rounded border p-1"
                          />
                          <span className="fw-semibold">{prod.nombreCorto || prod.nombre}</span>
                        </div>
                      </td>
                      <td className="text-center">{formatearPesos(prod.precio)}</td>
                      <td className="text-center">
                        <div className="input-group input-group-sm mx-auto" style={{ maxWidth: '110px' }}>
                          <input
                            type="number"
                            min="0"
                            aria-label={`Stock de ${prod.nombreCorto || prod.nombre}`}
                            className="form-control text-center fw-bold"
                            value={stocksTemp[prod.id] ?? prod.stock}
                            onChange={(e) =>
                              setStocksTemp((prev) => ({ ...prev, [prod.id]: e.target.value }))
                            }
                          />
                        </div>
                      </td>
                      <td className="text-center">
                        {esAgotado ? (
                          <span className="badge bg-danger">Agotado</span>
                        ) : esCritico ? (
                          <span className="badge bg-warning text-dark">Stock Bajo</span>
                        ) : (
                          <span className="badge bg-success">Disponible</span>
                        )}
                      </td>
                      <td className="text-center">
                        <button
                          type="button"
                          className="btn btn-sm text-white fw-semibold"
                          style={{ backgroundColor: '#5b4b7a' }}
                          onClick={() => handleGuardarStock(prod)}
                        >
                          Guardar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: CRUD DE PRODUCTOS */}
      {tabActiva === 'productos' && (
        <section aria-labelledby="titulo-productos">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h2 id="titulo-productos" className="h5 fw-bold m-0">Catálogo de Productos</h2>
              <p className="text-muted small mb-0">
                Crea, edita y elimina figuras. Los cambios se guardan en la base de datos del backend.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm text-white fw-bold"
              style={{ backgroundColor: '#5b4b7a' }}
              onClick={abrirNuevoProducto}
            >
              + Nuevo Producto
            </button>
          </div>

          <div className="table-responsive bg-white rounded shadow-sm border">
            <table className="table table-hover align-middle mb-0">
              <caption className="visually-hidden">Productos del catálogo</caption>
              <thead className="table-light">
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col" className="text-center">Precio</th>
                  <th scope="col" className="text-center">Stock</th>
                  <th scope="col">Categoría</th>
                  <th scope="col" className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {inventario.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center text-muted py-4">
                      No hay productos en el catálogo.
                    </td>
                  </tr>
                ) : (
                  inventario.map((prod) => (
                    <tr key={prod.id}>
                      <td>
                        <div className="d-flex align-items-center">
                          <img
                            src={prod.imagen}
                            alt={prod.nombre}
                            style={{ width: '48px', height: '48px', objectFit: 'contain', backgroundColor: '#f8f9fa' }}
                            className="me-3 rounded border p-1"
                          />
                          <div>
                            <div className="fw-semibold">{prod.nombreCorto || prod.nombre}</div>
                            <small className="text-muted"><code>{prod.id}</code></small>
                          </div>
                        </div>
                      </td>
                      <td className="text-center">{formatearPesos(prod.precio)}</td>
                      <td className="text-center">{prod.stock}</td>
                      <td className="small">{prod.categoria || 'Sin categoría'}</td>
                      <td className="text-center">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary me-2"
                          onClick={() => abrirEditarProducto(prod)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleEliminarProducto(prod)}
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: GESTIÓN DE USUARIOS */}
      {tabActiva === 'usuarios' && (
        <section aria-labelledby="titulo-usuarios">
          <div className="row g-3 mb-4 text-center">
            <div className="col-12 col-md-4">
              <div className="bg-white p-3 rounded border shadow-sm">
                <span className="text-muted small d-block">Total Usuarios</span>
                <span className="fs-3 fw-bold" style={{ color: '#5b4b7a' }}>{totalUsuarios}</span>
              </div>
            </div>
            <div className="col-12 col-md-4">
              <div className="bg-white p-3 rounded border shadow-sm">
                <span className="text-muted small d-block">Administradores</span>
                <span className="fs-3 fw-bold text-primary">{totalAdmins}</span>
              </div>
            </div>
            <div className="col-12 col-md-4">
              <div className="bg-white p-3 rounded border shadow-sm">
                <span className="text-muted small d-block">Clientes</span>
                <span className="fs-3 fw-bold text-secondary">{totalClientes}</span>
              </div>
            </div>
          </div>

          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 id="titulo-usuarios" className="h5 fw-bold m-0">Usuarios Registrados</h2>
            <button
              type="button"
              className="btn btn-sm text-white fw-bold"
              style={{ backgroundColor: '#5b4b7a' }}
              onClick={() => setMostrarModalNuevo(true)}
            >
              + Nuevo Usuario
            </button>
          </div>

          <div className="table-responsive bg-white rounded shadow-sm border">
            <table className="table table-hover align-middle mb-0">
              <caption className="visually-hidden">Usuarios registrados</caption>
              <thead className="table-light">
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">RUN</th>
                  <th scope="col">Correo</th>
                  <th scope="col" className="text-center">Rol</th>
                  <th scope="col" className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center text-muted py-4">
                      No hay usuarios registrados.
                    </td>
                  </tr>
                ) : (
                  usuarios.map((user) => {
                    const esAdmin = user.rol === 'admin';
                    const esVendedor = user.rol === 'vendedor';
                    const esSesionPropia =
                      sesion?.email && sesion.email.toLowerCase() === user.email.toLowerCase();

                    return (
                      <tr key={user.id}>
                        <td>
                          <div className="fw-semibold">{user.nombre} {user.apellidos || ''}</div>
                          {esSesionPropia && <small className="text-primary fw-bold">(Tú)</small>}
                        </td>
                        <td><code>{user.run || '—'}</code></td>
                        <td><code>{user.email}</code></td>
                        <td className="text-center">
                          <span
                            className={`badge ${esAdmin ? 'bg-primary' : esVendedor ? 'bg-success' : 'bg-secondary'}`}
                          >
                            {esAdmin ? '🛡️ Administrador' : esVendedor ? '🧑‍💼 Vendedor' : '👤 Cliente'}
                          </span>
                        </td>
                        <td className="text-center">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary me-2"
                            onClick={() => setUsuarioEditando({ ...user, password: '' })}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            disabled={esSesionPropia}
                            title={esSesionPropia ? 'No puedes eliminar tu cuenta activa' : ''}
                            onClick={() => eliminarUsuarioAdmin(user.id)}
                          >
                            Eliminar
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* MODAL CREAR/EDITAR PRODUCTO */}
      {productoEditando && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h2 className="modal-title h5 fw-bold">
                  {productoEditando.esNuevo ? 'Crear Producto' : 'Editar Producto'}
                </h2>
                <button type="button" className="btn-close" onClick={() => setProductoEditando(null)}></button>
              </div>
              <form onSubmit={handleSubmitProducto}>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <label htmlFor="prodId" className="form-label fw-bold">Identificador (slug)</label>
                      <input
                        id="prodId"
                        type="text"
                        className="form-control"
                        required
                        disabled={!productoEditando.esNuevo}
                        placeholder="figura-test"
                        value={productoEditando.id}
                        onChange={(e) => setProductoEditando({ ...productoEditando, id: e.target.value })}
                      />
                      <small className="form-text text-muted">Solo minúsculas, números y guiones.</small>
                    </div>
                    <div className="col-12 col-md-6">
                      <label htmlFor="prodNombreCorto" className="form-label fw-bold">Nombre corto</label>
                      <input
                        id="prodNombreCorto"
                        type="text"
                        className="form-control"
                        value={productoEditando.nombreCorto}
                        onChange={(e) => setProductoEditando({ ...productoEditando, nombreCorto: e.target.value })}
                      />
                    </div>
                    <div className="col-12">
                      <label htmlFor="prodNombre" className="form-label fw-bold">Nombre completo</label>
                      <input
                        id="prodNombre"
                        type="text"
                        className="form-control"
                        required
                        value={productoEditando.nombre}
                        onChange={(e) => setProductoEditando({ ...productoEditando, nombre: e.target.value })}
                      />
                    </div>
                    <div className="col-6 col-md-4">
                      <label htmlFor="prodPrecio" className="form-label fw-bold">Precio (CLP)</label>
                      <input
                        id="prodPrecio"
                        type="number"
                        min="0"
                        className="form-control"
                        required
                        value={productoEditando.precio}
                        onChange={(e) => setProductoEditando({ ...productoEditando, precio: e.target.value })}
                      />
                    </div>
                    <div className="col-6 col-md-4">
                      <label htmlFor="prodStock" className="form-label fw-bold">Stock</label>
                      <input
                        id="prodStock"
                        type="number"
                        min="0"
                        className="form-control"
                        required
                        value={productoEditando.stock}
                        onChange={(e) => setProductoEditando({ ...productoEditando, stock: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label htmlFor="prodCategoria" className="form-label fw-bold">Categoría</label>
                      <select
                        id="prodCategoria"
                        className="form-select"
                        value={productoEditando.categoriaId}
                        onChange={(e) => setProductoEditando({ ...productoEditando, categoriaId: e.target.value })}
                      >
                        <option value="">Sin categoría</option>
                        {categorias.map(([id, nombre]) => (
                          <option key={id} value={id}>{nombre}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12 col-md-6">
                      <label htmlFor="prodDistribuidor" className="form-label fw-bold">Distribuidor</label>
                      <input
                        id="prodDistribuidor"
                        type="text"
                        className="form-control"
                        value={productoEditando.distribuidor}
                        onChange={(e) => setProductoEditando({ ...productoEditando, distribuidor: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label htmlFor="prodImagen" className="form-label fw-bold">URL de imagen</label>
                      <input
                        id="prodImagen"
                        type="text"
                        className="form-control"
                        placeholder="/images/figura.webp"
                        value={productoEditando.imagen}
                        onChange={(e) => setProductoEditando({ ...productoEditando, imagen: e.target.value })}
                      />
                    </div>
                    <div className="col-12">
                      <label htmlFor="prodDescripcion" className="form-label fw-bold">Descripción</label>
                      <textarea
                        id="prodDescripcion"
                        className="form-control"
                        rows="3"
                        value={productoEditando.descripcion}
                        onChange={(e) => setProductoEditando({ ...productoEditando, descripcion: e.target.value })}
                      ></textarea>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setProductoEditando(null)}>
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn text-white fw-bold"
                    style={{ backgroundColor: '#5b4b7a' }}
                    disabled={guardandoProducto}
                  >
                    {guardandoProducto ? 'Guardando…' : 'Guardar Producto'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CREAR NUEVO USUARIO */}
      {mostrarModalNuevo && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h2 className="modal-title h5 fw-bold">Crear Nuevo Usuario</h2>
                <button type="button" className="btn-close" onClick={() => setMostrarModalNuevo(false)}></button>
              </div>
              <form onSubmit={handleSubmitNuevoUsuario}>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <label htmlFor="nuevoNombre" className="form-label fw-bold">Nombre</label>
                      <input
                        id="nuevoNombre"
                        type="text"
                        className="form-control"
                        required
                        value={nuevoUser.nombre}
                        onChange={(e) => setNuevoUser({ ...nuevoUser, nombre: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label htmlFor="nuevoApellidos" className="form-label fw-bold">Apellidos</label>
                      <input
                        id="nuevoApellidos"
                        type="text"
                        className="form-control"
                        value={nuevoUser.apellidos}
                        onChange={(e) => setNuevoUser({ ...nuevoUser, apellidos: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label htmlFor="nuevoRun" className="form-label fw-bold">RUN</label>
                      <input
                        id="nuevoRun"
                        type="text"
                        className="form-control"
                        placeholder="12345678-9"
                        value={nuevoUser.run}
                        onChange={(e) => setNuevoUser({ ...nuevoUser, run: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label htmlFor="nuevoEmail" className="form-label fw-bold">Correo Electrónico</label>
                      <input
                        id="nuevoEmail"
                        type="email"
                        className="form-control"
                        required
                        value={nuevoUser.email}
                        onChange={(e) => setNuevoUser({ ...nuevoUser, email: e.target.value })}
                      />
                    </div>
                    <div className="col-12">
                      <label htmlFor="nuevoDireccion" className="form-label fw-bold">Dirección</label>
                      <input
                        id="nuevoDireccion"
                        type="text"
                        className="form-control"
                        value={nuevoUser.direccion}
                        onChange={(e) => setNuevoUser({ ...nuevoUser, direccion: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label htmlFor="nuevoPassword" className="form-label fw-bold">Contraseña (mín. 6)</label>
                      <input
                        id="nuevoPassword"
                        type="password"
                        className="form-control"
                        required
                        value={nuevoUser.password}
                        onChange={(e) => setNuevoUser({ ...nuevoUser, password: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label htmlFor="nuevoRol" className="form-label fw-bold">Rol</label>
                      <select
                        id="nuevoRol"
                        className="form-select"
                        value={nuevoUser.rol}
                        onChange={(e) => setNuevoUser({ ...nuevoUser, rol: e.target.value })}
                      >
                        <option value="cliente">Cliente</option>
                        <option value="vendedor">Vendedor</option>
                        <option value="admin">Administrador</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setMostrarModalNuevo(false)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn text-white fw-bold" style={{ backgroundColor: '#5b4b7a' }}>
                    Crear Usuario
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDITAR USUARIO */}
      {usuarioEditando && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h2 className="modal-title h5 fw-bold">Editar Usuario</h2>
                <button type="button" className="btn-close" onClick={() => setUsuarioEditando(null)}></button>
              </div>
              <form onSubmit={handleSubmitEditarUsuario}>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <label htmlFor="editNombre" className="form-label fw-bold">Nombre</label>
                      <input
                        id="editNombre"
                        type="text"
                        className="form-control"
                        required
                        value={usuarioEditando.nombre}
                        onChange={(e) => setUsuarioEditando({ ...usuarioEditando, nombre: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label htmlFor="editApellidos" className="form-label fw-bold">Apellidos</label>
                      <input
                        id="editApellidos"
                        type="text"
                        className="form-control"
                        value={usuarioEditando.apellidos || ''}
                        onChange={(e) => setUsuarioEditando({ ...usuarioEditando, apellidos: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label htmlFor="editRun" className="form-label fw-bold">RUN</label>
                      <input
                        id="editRun"
                        type="text"
                        className="form-control"
                        placeholder="12345678-9"
                        value={usuarioEditando.run || ''}
                        onChange={(e) => setUsuarioEditando({ ...usuarioEditando, run: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label htmlFor="editEmail" className="form-label fw-bold">Correo Electrónico</label>
                      <input
                        id="editEmail"
                        type="email"
                        className="form-control"
                        required
                        value={usuarioEditando.email}
                        onChange={(e) => setUsuarioEditando({ ...usuarioEditando, email: e.target.value })}
                      />
                    </div>
                    <div className="col-12">
                      <label htmlFor="editDireccion" className="form-label fw-bold">Dirección</label>
                      <input
                        id="editDireccion"
                        type="text"
                        className="form-control"
                        value={usuarioEditando.direccion || ''}
                        onChange={(e) => setUsuarioEditando({ ...usuarioEditando, direccion: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label htmlFor="editPassword" className="form-label fw-bold">Nueva Contraseña (opcional)</label>
                      <input
                        id="editPassword"
                        type="password"
                        className="form-control"
                        placeholder="Dejar en blanco para mantener la actual"
                        value={usuarioEditando.password}
                        onChange={(e) => setUsuarioEditando({ ...usuarioEditando, password: e.target.value })}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label htmlFor="editRol" className="form-label fw-bold">Rol</label>
                      <select
                        id="editRol"
                        className="form-select"
                        value={usuarioEditando.rol}
                        onChange={(e) => setUsuarioEditando({ ...usuarioEditando, rol: e.target.value })}
                      >
                        <option value="cliente">Cliente</option>
                        <option value="vendedor">Vendedor</option>
                        <option value="admin">Administrador</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setUsuarioEditando(null)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn text-white fw-bold" style={{ backgroundColor: '#5b4b7a' }}>
                    Guardar Cambios
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
