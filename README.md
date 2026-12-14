# MachanStore — Frontend

SPA en React para **MachanStore**, tienda de figuras de colección del proyecto Fullstack 2 de Duoc UC.

**Integrantes:** Kevin (CEO) · Benjamín Tapia · William Zamorano

> Este repositorio contiene **solo el frontend**. El backend está en:
> https://github.com/2bhnk/ProyectoFullstack2-Backend

---

## 1. Tecnologías

| Capa | Tecnología |
|---|---|
| UI | React 19 + Vite |
| Ruteo | React Router 7 |
| Estilos | Bootstrap 5 + CSS propio |
| Estado global | Context API (`AuthContext`, `CartContext`) |
| HTTP | `fetch` centralizado en `src/services/api.js` |
| Pruebas | Vitest + Testing Library + jsdom |
| Cobertura | `@vitest/coverage-v8` |

---

## 2. Requisitos

- **Node.js 18+** (probado con Node 26).
- **npm 9+**.
- Backend corriendo en `http://localhost:8067` (o la URL configurada).

---

## 3. Instalación y ejecución

```powershell
cd ProyectoFullstack2-Frontend-main
npm install
npm run dev
```

La aplicación queda en `http://localhost:5173`.

### URL del backend
Por defecto se usa `http://localhost:8067`. Para cambiarla, crear un archivo `.env` en la raíz del frontend:

```env
VITE_API_URL=http://localhost:8067
```

> El backend debe arrancar con `JWT_SECRET` configurado. Ver el README del backend.

---

## 4. Scripts disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo Vite. |
| `npm run build` | Build de producción en `dist/`. |
| `npm run preview` | Previsualiza el build. |
| `npm run lint` | ESLint. |
| `npm test` | Vitest en modo interactivo. |
| `npx vitest run` | Ejecuta las pruebas una vez. |
| `npm run coverage` | Ejecuta pruebas y genera cobertura. |

---

## 5. Funcionalidades

### Tienda
- Catálogo de figuras con búsqueda, filtros y detalle.
- Carrito persistido en `localStorage`.
- Validación de stock antes de agregar o aumentar cantidades.
- Cupones: `DUOC20` / correo `@duocuc.cl` (20%) y `PRIDE10` (10%).
- Resumen con subtotal, descuento, despacho estimado y total.

### Registro y sesión
- Registro con **nombre, apellidos, RUN, correo, contraseña y dirección**.
- Validación de RUN chileno con dígito verificador (módulo 11) en el cliente.
- Login con JWT.
- Sesión persistida con `{ token, refreshToken }`.
- Renovación automática de sesión con refresh token.
- Cierre de sesión si el refresh token ya no es válido.

### Checkout
- Página protegida `/checkout`.
- Dirección y comuna de despacho obligatorias.
- Pago con tarjeta o transferencia.
- Envío gratis desde $50.000; bajo ese monto $4.990.
- Resultado visual de pago aprobado o rechazado.
- El backend es la fuente de verdad de precios, stock y total.

### Panel de administración (`/admin`, solo ADMIN)
- **Inventario y stock:** actualización por producto y restablecimiento base.
- **Productos (CRUD):** crear, editar y eliminar productos.
- **Usuarios:** crear, editar y eliminar; incluye RUN, apellidos y dirección.
- Etiquetas semánticas: `h1`, `header`, `nav`, `section`, `table` con `caption`.

### Órdenes (`/pedidos`)
- `CLIENTE`: solo sus boletas.
- `ADMIN`/`VENDEDOR`: todas las órdenes.
- Detalle con productos, subtotal, descuento, despacho, método de pago, últimos 4 dígitos, estado del pago y dirección de envío.

---

## 6. Rutas principales

| Ruta | Acceso | Página |
|---|---|---|
| `/` | Público | Inicio |
| `/productos` | Público | Catálogo |
| `/producto/:id` | Público | Detalle |
| `/blog` | Público | Blog |
| `/contacto` | Público | Contacto |
| `/carrito` | Público | Carrito |
| `/login` | Público | Inicio de sesión |
| `/registro` | Público | Registro |
| `/checkout` | CLIENTE / ADMIN | Checkout |
| `/pedidos` | Autenticado | Historial de órdenes |
| `/admin` | ADMIN | Panel de administración |

---

## 7. Cuentas de prueba (correos)

Estas cuentas las crea el `DataSeeder` del backend al arrancar con la base de datos vacía:

| Rol | Correo | Contraseña |
|---|---|---|
| ADMIN | `admin@machanstore.cl` | `admin123` |
| VENDEDOR | `vendedor@machanstore.cl` | `vendedor123` |
| CLIENTE | `cliente@machanstore.cl` | `cliente123` |
| CLIENTE | `daniela@correo.cl` | `cliente123` |

> Correo extra para pruebas de cupón: cualquier cuenta con dominio `@duocuc.cl` aplica el cupón `DUOC20` (20% de descuento).

### Tarjetas de prueba del checkout
| Número | Resultado |
|---|---|
| `1234567890123456` | Pago aprobado |
| `4000000000000002` | Pago rechazado |
| Cualquier tarjeta terminada en `0000` | Pago rechazado |

---

## 8. Pruebas y cobertura

```powershell
npx vitest run
npm run coverage
```

Estado actual:
- **92 pruebas**, 0 fallos.
- **90,96% statements**, **91,98% lines**, **92,30% functions**, **77,30% branches**.

Tipos de prueba cubiertos:
- Renderizado y renderizado condicional.
- Props y estado.
- Eventos (clics, cambios de campo, envíos de formulario).
- Manipulación del DOM (valores de inputs, clases, atributos y nodos que aparecen/desaparecen).

Archivos cubiertos por la configuración de cobertura:
- `Navbar.jsx`, `ProductCard.jsx`
- `AuthContext.jsx`, `CartContext.jsx`
- `Admin.jsx`, `Carrito.jsx`, `Checkout.jsx`, `Login.jsx`, `Registro.jsx`

Umbrales configurados en `vite.config.js`:
```js
thresholds: { statements: 80, branches: 70, functions: 80, lines: 80 }
```

---

## 9. Estructura del proyecto

```text
src/
├── components/   # Navbar, Footer, ProductCard y sus pruebas
├── context/      # AuthContext, CartContext y pruebas
├── data/         # Catálogo inicial
├── pages/        # Home, Productos, Carrito, Checkout, Admin, Pedidos, etc.
├── services/     # Cliente HTTP (fetch + JWT)
├── App.jsx       # Rutas y protección por rol
└── main.jsx      # Punto de entrada
```

---

## 10. Integración con el backend

1. `src/services/api.js` centraliza las peticiones y adjunta `Authorization: Bearer`.
2. `AuthContext` guarda `token` y `refreshToken`, valida `/auth/me` y renueva con `/auth/refresh`.
3. `CartContext` carga el catálogo desde `/api/v2/productos`, procesa el checkout y ejecuta el CRUD de productos.
4. `RutaProtegida` en `App.jsx` evita el acceso a rutas sin sesión o con rol incorrecto.
5. La autorización real siempre ocurre en el backend.

---

## 11. Documentación del proyecto

La documentación interna del equipo (ERS, checklist, guías) se mantiene fuera del repositorio y no se versiona.

---

## 12. Solución de problemas

| Problema | Causa probable | Solución |
|---|---|---|
| “No se pudo conectar con el servidor” | Backend apagado o URL incorrecta | Arrancar backend y revisar `VITE_API_URL`. |
| El backend no arranca | Falta `JWT_SECRET` | Configurar la variable de entorno. |
| Error CORS | Origen no permitido | Agregar el origen a `ALLOWED_ORIGINS` o usar `localhost:5173`. |
| 401 al recargar | Token expirado sin refresh válido | Iniciar sesión nuevamente. |
| No aparecen productos | Catálogo no cargado | Verificar backend y consola/Network. |
| El pago se rechaza | Tarjeta de prueba de rechazo | Usar `1234567890123456` para aprobar. |
