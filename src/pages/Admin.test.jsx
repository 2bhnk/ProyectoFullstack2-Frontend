import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import { Admin } from './Admin';

const inventarioMock = [
  {
    id: 'nendoroid-test',
    nombre: 'Nendoroid Test Completo',
    nombreCorto: 'Nendoroid Test',
    precio: 73990,
    stock: 8,
    imagen: '/images/test.webp',
    distribuidor: 'Good Smile',
    categoria: 'Nendoroid / Chibi',
    categoriaId: 1,
    descripcion: 'Figura de prueba'
  },
  {
    id: 'figura-agotada',
    nombre: 'Figura Agotada',
    nombreCorto: 'Agotada',
    precio: 19990,
    stock: 0,
    imagen: '/images/agotada.webp',
    distribuidor: 'Marca',
    categoria: 'POP UP PARADE',
    categoriaId: 2,
    descripcion: ''
  }
];

const renderAdmin = (cartOverrides = {}, usuariosExtra = []) => {
  const cart = {
    inventario: inventarioMock,
    actualizarStockAdmin: vi.fn().mockResolvedValue({ exito: true }),
    restablecerInventario: vi.fn().mockResolvedValue({ exito: true }),
    crearProductoAdmin: vi.fn().mockResolvedValue({ exito: true, mensaje: 'Producto creado' }),
    editarProductoAdmin: vi.fn().mockResolvedValue({ exito: true, mensaje: 'Producto actualizado' }),
    eliminarProductoAdmin: vi.fn().mockResolvedValue({ exito: true, mensaje: 'Producto eliminado' }),
    mostrarNotificacion: vi.fn(),
    ...cartOverrides
  };
  const auth = {
    usuarios: [
      { id: 1, nombre: 'Admin', apellidos: 'Machan', run: '12345678-5', email: 'admin@machanstore.cl', rol: 'admin' },
      { id: 2, nombre: 'Cliente', apellidos: 'Demo', run: '15678901-1', email: 'cliente@machanstore.cl', rol: 'cliente' },
      ...usuariosExtra
    ],
    sesion: { id: 1, nombre: 'Admin', email: 'admin@machanstore.cl', rol: 'admin' },
    crearUsuarioAdmin: vi.fn().mockResolvedValue({ exito: true, mensaje: 'Usuario creado' }),
    editarUsuarioAdmin: vi.fn().mockResolvedValue({ exito: true, mensaje: 'Usuario editado' }),
    eliminarUsuarioAdmin: vi.fn().mockResolvedValue({ exito: true })
  };

  render(
    <AuthContext.Provider value={auth}>
      <CartContext.Provider value={cart}>
        <Admin />
      </CartContext.Provider>
    </AuthContext.Provider>
  );
  return { cart, auth };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Panel de Administración', () => {
  it('usa un h1 único y etiquetas semánticas de navegación', () => {
    renderAdmin();
    expect(screen.getByRole('heading', { level: 1, name: /Panel de Administración/i })).toBeDefined();
    expect(screen.getByRole('navigation', { name: /Secciones del panel/i })).toBeDefined();
  });

  it('muestra el badge de rol correcto para admin, vendedor y cliente', () => {
    renderAdmin({}, [
      {
        id: 3,
        nombre: 'Valentina',
        apellidos: 'Vendedora Pérez',
        run: '13456789-9',
        email: 'vendedor@machanstore.cl',
        rol: 'vendedor'
      }
    ]);
    fireEvent.click(screen.getByRole('button', { name: /Gestión de Usuarios/i }));

    expect(screen.getByText('🛡️ Administrador')).toBeDefined();
    expect(screen.getByText('🧑‍💼 Vendedor')).toBeDefined();
    expect(screen.getByText('👤 Cliente')).toBeDefined();
  });

  it('permite crear un producto desde la pestaña CRUD', async () => {
    const { cart } = renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Productos \(CRUD\)/i }));

    expect(screen.getByText('Nendoroid Test')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Producto/i }));

    fireEvent.change(screen.getByLabelText('Identificador (slug)'), { target: { value: 'figura-test' } });
    fireEvent.change(screen.getByLabelText('Nombre corto'), { target: { value: 'Figura Test' } });
    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: 'Figura Test Completa' } });
    fireEvent.change(screen.getByLabelText('Precio (CLP)'), { target: { value: '19990' } });
    fireEvent.change(screen.getByLabelText('Stock'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Categoría'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Distribuidor'), { target: { value: 'Marca Test' } });
    fireEvent.change(screen.getByLabelText('URL de imagen'), { target: { value: '/images/test.webp' } });

    fireEvent.click(screen.getByRole('button', { name: /Guardar Producto/i }));

    await waitFor(() =>
      expect(cart.crearProductoAdmin).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'figura-test',
          nombre: 'Figura Test Completa',
          precio: 19990,
          stock: 5,
          categoriaId: 1,
          distribuidor: 'Marca Test'
        })
      )
    );
  });

  it('permite editar un producto existente', async () => {
    const { cart } = renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Productos \(CRUD\)/i }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0]);

    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: 'Nendoroid Editado' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar Producto/i }));

    await waitFor(() =>
      expect(cart.editarProductoAdmin).toHaveBeenCalledWith(
        'nendoroid-test',
        expect.objectContaining({ nombre: 'Nendoroid Editado' })
      )
    );
  });

  it('permite eliminar un producto confirmando la acción', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { cart } = renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Productos \(CRUD\)/i }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

    await waitFor(() => expect(cart.eliminarProductoAdmin).toHaveBeenCalledWith('nendoroid-test'));
  });

  it('el formulario de usuario incluye RUN, apellidos y dirección', () => {
    renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Gestión de Usuarios/i }));
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Usuario/i }));

    expect(screen.getByLabelText('Apellidos')).toBeDefined();
    expect(screen.getByLabelText('RUN')).toBeDefined();
    expect(screen.getByLabelText('Dirección')).toBeDefined();
  });

  it('actualiza el stock desde la pestaña de inventario', async () => {
    const { cart } = renderAdmin();
    const inputs = screen.getAllByRole('spinbutton');
    fireEvent.change(inputs[0], { target: { value: '12' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Guardar' })[0]);

    await waitFor(() => expect(cart.actualizarStockAdmin).toHaveBeenCalledWith('nendoroid-test', 12));
  });

  it('restablece el inventario base', async () => {
    const { cart } = renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Restablecer Inventario Base/i }));
    await waitFor(() => expect(cart.restablecerInventario).toHaveBeenCalled());
  });

  it('crea un usuario con RUN, apellidos y dirección', async () => {
    const { auth } = renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Gestión de Usuarios/i }));
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Usuario/i }));

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Nuevo' } });
    fireEvent.change(screen.getByLabelText('Apellidos'), { target: { value: 'Usuario Test' } });
    fireEvent.change(screen.getByLabelText('RUN'), { target: { value: '18000001-1' } });
    fireEvent.change(screen.getByLabelText('Correo Electrónico'), {
      target: { value: 'nuevo@machanstore.cl' }
    });
    fireEvent.change(screen.getByLabelText('Dirección'), { target: { value: 'Av. Test 123' } });
    fireEvent.change(screen.getByLabelText('Contraseña (mín. 6)'), { target: { value: 'secreto1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear Usuario' }));

    await waitFor(() =>
      expect(auth.crearUsuarioAdmin).toHaveBeenCalledWith(
        expect.objectContaining({
          nombre: 'Nuevo',
          apellidos: 'Usuario Test',
          run: '18000001-1',
          email: 'nuevo@machanstore.cl',
          direccion: 'Av. Test 123'
        })
      )
    );
  });

  it('edita y elimina usuarios desde la tabla', async () => {
    const { auth } = renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Gestión de Usuarios/i }));

    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0]);
    fireEvent.change(screen.getByLabelText('Dirección'), { target: { value: 'Nueva Dirección 456' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar Cambios/i }));

    await waitFor(() =>
      expect(auth.editarUsuarioAdmin).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, direccion: 'Nueva Dirección 456' })
      )
    );

    const eliminar = screen.getAllByRole('button', { name: 'Eliminar' });
    fireEvent.click(eliminar[1]);
    await waitFor(() => expect(auth.eliminarUsuarioAdmin).toHaveBeenCalledWith(2));
  });

  it('rechaza un identificador de producto inválido', async () => {
    const { cart } = renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Productos \(CRUD\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Producto/i }));

    fireEvent.change(screen.getByLabelText('Identificador (slug)'), { target: { value: 'MAL ID' } });
    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: 'Producto Inválido' } });
    fireEvent.change(screen.getByLabelText('Precio (CLP)'), { target: { value: '1000' } });
    fireEvent.change(screen.getByLabelText('Stock'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar Producto/i }));

    expect(cart.crearProductoAdmin).not.toHaveBeenCalled();
    expect(screen.getByText(/identificador debe usar minúsculas/i)).toBeDefined();
  });

  it('guarda todos los campos del modal de edición de usuario', async () => {
    const { auth } = renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Gestión de Usuarios/i }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0]);

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText('Apellidos'), { target: { value: 'Admin Editada' } });
    fireEvent.change(screen.getByLabelText('RUN'), { target: { value: '12345678-5' } });
    fireEvent.change(screen.getByLabelText('Correo Electrónico'), {
      target: { value: 'ana@machanstore.cl' }
    });
    fireEvent.change(screen.getByLabelText('Nueva Contraseña (opcional)'), {
      target: { value: 'nuevaclave1' }
    });
    fireEvent.change(screen.getByLabelText('Rol'), { target: { value: 'vendedor' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar Cambios/i }));

    await waitFor(() =>
      expect(auth.editarUsuarioAdmin).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 1,
          nombre: 'Ana',
          apellidos: 'Admin Editada',
          run: '12345678-5',
          email: 'ana@machanstore.cl',
          password: 'nuevaclave1',
          rol: 'vendedor'
        })
      )
    );
  });

  it('permite asignar el rol al crear un usuario', async () => {
    const { auth } = renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Gestión de Usuarios/i }));
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Usuario/i }));

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Vendedor' } });
    fireEvent.change(screen.getByLabelText('Apellidos'), { target: { value: 'Nuevo Rol' } });
    fireEvent.change(screen.getByLabelText('RUN'), { target: { value: '17000002-2' } });
    fireEvent.change(screen.getByLabelText('Correo Electrónico'), {
      target: { value: 'vendedor@machanstore.cl' }
    });
    fireEvent.change(screen.getByLabelText('Contraseña (mín. 6)'), { target: { value: 'clave123' } });
    fireEvent.change(screen.getByLabelText('Rol'), { target: { value: 'vendedor' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear Usuario' }));

    await waitFor(() =>
      expect(auth.crearUsuarioAdmin).toHaveBeenCalledWith(
        expect.objectContaining({ nombre: 'Vendedor', rol: 'vendedor' })
      )    );
  });

  it('cierra los modales de usuario al cancelar', () => {
    renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Gestión de Usuarios/i }));

    fireEvent.click(screen.getByRole('button', { name: /Nuevo Usuario/i }));
    expect(screen.getByRole('button', { name: 'Crear Usuario' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /Cancelar/i }));
    expect(screen.queryByRole('button', { name: 'Crear Usuario' })).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0]);
    expect(screen.getByRole('button', { name: /Guardar Cambios/i })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /Cancelar/i }));
    expect(screen.queryByRole('button', { name: /Guardar Cambios/i })).toBeNull();
  });

  it('permite escribir la descripción y cancelar el modal de producto', () => {
    const { cart } = renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Productos \(CRUD\)/i }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0]);

    fireEvent.change(screen.getByLabelText('Descripción'), {
      target: { value: 'Descripción de prueba editada' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Cancelar/i }));

    expect(cart.editarProductoAdmin).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Descripción')).toBeNull();
  });

  it('cierra los modales de usuario con el botón de cerrar', () => {
    renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Gestión de Usuarios/i }));

    fireEvent.click(screen.getByRole('button', { name: /Nuevo Usuario/i }));
    expect(screen.getByText('Crear Nuevo Usuario')).toBeDefined();
    fireEvent.click(document.querySelector('.modal .btn-close'));
    expect(screen.queryByRole('button', { name: 'Crear Usuario' })).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0]);
    expect(screen.getByText('Editar Usuario')).toBeDefined();
    fireEvent.change(screen.getByLabelText('RUN'), { target: { value: '13456789-9' } });
    fireEvent.click(document.querySelector('.modal .btn-close'));
    expect(screen.queryByRole('button', { name: /Guardar Cambios/i })).toBeNull();
  });
});
