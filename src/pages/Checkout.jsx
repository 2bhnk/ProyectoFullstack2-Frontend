import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';

const COSTO_DESPACHO = 4990;
const MONTO_ENVIO_GRATIS = 50000;

/**
 * Checkout: paso previo a confirmar la compra.
 * Recoge dirección/comuna de despacho y datos del pago simulado.
 * El backend calcula precios, descuento, despacho y decide si el pago
 * se aprueba o se rechaza (tarjeta terminada en 0000 o 4000000000000002).
 */
export const Checkout = () => {
  const { carrito, cupon, procesarCompra } = useContext(CartContext);
  const { sesion } = useContext(AuthContext);

  const [direccionDespacho, setDireccionDespacho] = useState(sesion?.direccion || '');
  const [comunaDespacho, setComunaDespacho] = useState('');
  const [metodoPago, setMetodoPago] = useState('TARJETA');
  const [numeroTarjeta, setNumeroTarjeta] = useState('');
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);

  const formatearCLP = (valor) =>
    new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', minimumFractionDigits: 0 }).format(valor || 0);

  const subtotal = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
  const descuento = cupon ? Math.round(subtotal * cupon.porcentaje) : 0;
  const costoDespacho = subtotal >= MONTO_ENVIO_GRATIS ? 0 : COSTO_DESPACHO;
  const total = Math.max(0, subtotal - descuento + costoDespacho);

  const validar = () => {
    const nuevos = {};
    if (direccionDespacho.trim().length < 5) {
      nuevos.direccionDespacho = 'Ingresa la calle y número de despacho.';
    }
    if (comunaDespacho.trim().length < 3) {
      nuevos.comunaDespacho = 'Ingresa la comuna de despacho.';
    }
    if (metodoPago === 'TARJETA' && !/^\d{16}$/.test(numeroTarjeta.replace(/\s/g, ''))) {
      nuevos.numeroTarjeta = 'El número de tarjeta debe tener 16 dígitos.';
    }
    setErrores(nuevos);
    return Object.keys(nuevos).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validar()) return;

    setEnviando(true);
    const res = await procesarCompra({
      direccionDespacho: direccionDespacho.trim(),
      comunaDespacho: comunaDespacho.trim(),
      metodoPago,
      numeroTarjeta: numeroTarjeta.replace(/\s/g, '')
    });
    setEnviando(false);
    if (res.exito) setResultado(res.boleta);
  };

  if (resultado) {
    const rechazado = resultado.estadoPago === 'RECHAZADO';
    return (
      <main className="container my-5 flex-grow-1" style={{ maxWidth: '720px' }}>
        <section
          className={`card border-0 shadow-sm ${rechazado ? 'border-start border-4 border-danger' : 'border-start border-4 border-success'}`}
          aria-labelledby="titulo-resultado"
        >
          <div className="card-body p-4">
            <h1 id="titulo-resultado" className="h3 fw-bold mb-3">
              {rechazado ? '❌ Pago rechazado' : '✅ ¡Compra confirmada!'}
            </h1>
            <p className="mb-4">
              {rechazado
                ? 'La tarjeta fue rechazada por la pasarela simulada. No se descontó stock: puedes volver a intentarlo con otra tarjeta.'
                : 'Tu pago fue aprobado y el stock fue descontado del inventario.'}
            </p>

            <dl className="row small mb-4">
              <dt className="col-sm-4">Boleta</dt>
              <dd className="col-sm-8">N° {resultado.id}</dd>

              <dt className="col-sm-4">Estado del pago</dt>
              <dd className="col-sm-8">
                <span className={`badge ${rechazado ? 'bg-danger' : 'bg-success'}`}>
                  {resultado.estadoPago}
                </span>
              </dd>

              <dt className="col-sm-4">Método de pago</dt>
              <dd className="col-sm-8">
                {resultado.metodoPago}
                {resultado.tarjetaUltimos4 ? ` · **** ${resultado.tarjetaUltimos4}` : ''}
              </dd>

              <dt className="col-sm-4">Despacho</dt>
              <dd className="col-sm-8">
                {resultado.direccionDespacho}, {resultado.comunaDespacho}
              </dd>

              <dt className="col-sm-4">Subtotal</dt>
              <dd className="col-sm-8">{formatearCLP(resultado.subtotal)}</dd>

              <dt className="col-sm-4">Descuento</dt>
              <dd className="col-sm-8">-{formatearCLP(resultado.descuento)}</dd>

              <dt className="col-sm-4">Costo de despacho</dt>
              <dd className="col-sm-8">
                {resultado.costoDespacho === 0 ? 'Gratis' : formatearCLP(resultado.costoDespacho)}
              </dd>

              <dt className="col-sm-4 fw-bold">Total</dt>
              <dd className="col-sm-8 fw-bold">{formatearCLP(resultado.total)}</dd>
            </dl>

            <div className="d-flex flex-wrap gap-2">
              <Link to="/pedidos" className="btn text-white fw-bold" style={{ backgroundColor: '#5b4b7a' }}>
                Ver mis pedidos
              </Link>
              <Link to="/productos" className="btn btn-outline-secondary">
                Seguir comprando
              </Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="container my-5 flex-grow-1">
      <h1 className="fw-bold mb-4">🧾 Finalizar compra</h1>

      {carrito.length === 0 ? (
        <div className="bg-white p-5 rounded border shadow-sm text-center">
          <p className="fs-5 mb-3">Tu carrito está vacío.</p>
          <Link to="/productos" className="btn text-white" style={{ backgroundColor: '#5b4b7a' }}>
            Explorar figuras
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="row g-4">
          <div className="col-12 col-lg-7">
            <section className="bg-white p-4 rounded border shadow-sm mb-4" aria-labelledby="titulo-despacho">
              <h2 id="titulo-despacho" className="h5 fw-bold mb-3">🚚 Datos de despacho</h2>

              <div className="mb-3">
                <label htmlFor="checkoutDireccion" className="form-label fw-bold">Dirección</label>
                <input
                  id="checkoutDireccion"
                  type="text"
                  className={`form-control ${errores.direccionDespacho ? 'is-invalid' : ''}`}
                  placeholder="Calle y número"
                  value={direccionDespacho}
                  onChange={(e) => setDireccionDespacho(e.target.value)}
                />
                {errores.direccionDespacho && (
                  <small className="text-danger d-block mt-1">{errores.direccionDespacho}</small>
                )}
              </div>

              <div className="mb-0">
                <label htmlFor="checkoutComuna" className="form-label fw-bold">Comuna</label>
                <input
                  id="checkoutComuna"
                  type="text"
                  className={`form-control ${errores.comunaDespacho ? 'is-invalid' : ''}`}
                  placeholder="Ej: Santiago"
                  value={comunaDespacho}
                  onChange={(e) => setComunaDespacho(e.target.value)}
                />
                {errores.comunaDespacho && (
                  <small className="text-danger d-block mt-1">{errores.comunaDespacho}</small>
                )}
              </div>
            </section>

            <section className="bg-white p-4 rounded border shadow-sm" aria-labelledby="titulo-pago">
              <h2 id="titulo-pago" className="h5 fw-bold mb-3">💳 Pago</h2>

              <fieldset className="mb-3">
                <legend className="form-label fw-bold fs-6">Método de pago</legend>
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="radio"
                    name="metodoPago"
                    id="pagoTarjeta"
                    value="TARJETA"
                    checked={metodoPago === 'TARJETA'}
                    onChange={(e) => setMetodoPago(e.target.value)}
                  />
                  <label className="form-check-label" htmlFor="pagoTarjeta">Tarjeta de crédito/débito</label>
                </div>
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="radio"
                    name="metodoPago"
                    id="pagoTransferencia"
                    value="TRANSFERENCIA"
                    checked={metodoPago === 'TRANSFERENCIA'}
                    onChange={(e) => setMetodoPago(e.target.value)}
                  />
                  <label className="form-check-label" htmlFor="pagoTransferencia">Transferencia bancaria</label>
                </div>
              </fieldset>

              {metodoPago === 'TARJETA' && (
                <div className="mb-0">
                  <label htmlFor="checkoutTarjeta" className="form-label fw-bold">Número de tarjeta</label>
                  <input
                    id="checkoutTarjeta"
                    type="text"
                    inputMode="numeric"
                    maxLength="19"
                    className={`form-control ${errores.numeroTarjeta ? 'is-invalid' : ''}`}
                    placeholder="1234 5678 9012 3456"
                    value={numeroTarjeta}
                    onChange={(e) => setNumeroTarjeta(e.target.value)}
                  />
                  {errores.numeroTarjeta && (
                    <small className="text-danger d-block mt-1">{errores.numeroTarjeta}</small>
                  )}
                  <small className="form-text text-muted">
                    Demo: usa <code>1234567890123456</code> para aprobar o <code>4000000000000002</code> para simular rechazo.
                  </small>
                </div>
              )}
            </section>
          </div>

          <div className="col-12 col-lg-5">
            <aside className="bg-white p-4 rounded border shadow-sm" aria-labelledby="titulo-resumen">
              <h2 id="titulo-resumen" className="h5 fw-bold mb-3">Resumen del pedido</h2>

              <ul className="list-unstyled small mb-3">
                {carrito.map((item) => (
                  <li key={item.id} className="d-flex justify-content-between mb-1">
                    <span>{item.nombre} × {item.cantidad}</span>
                    <span className="fw-semibold">{formatearCLP(item.precio * item.cantidad)}</span>
                  </li>
                ))}
              </ul>

              <hr />

              <div className="d-flex justify-content-between mb-1">
                <span className="text-muted">Subtotal:</span>
                <span>{formatearCLP(subtotal)}</span>
              </div>
              {cupon && (
                <div className="d-flex justify-content-between mb-1 text-success">
                  <span>Descuento ({cupon.codigo}):</span>
                  <span>-{formatearCLP(descuento)}</span>
                </div>
              )}
              <div className="d-flex justify-content-between mb-1">
                <span className="text-muted">Despacho:</span>
                <span>{costoDespacho === 0 ? 'Gratis' : formatearCLP(costoDespacho)}</span>
              </div>

              <hr />

              <div className="d-flex justify-content-between align-items-center mb-3">
                <span className="fw-bold">Total:</span>
                <span className="fs-5 fw-bold text-success">{formatearCLP(total)}</span>
              </div>

              <p className="small text-muted">
                Envío gratis desde {formatearCLP(MONTO_ENVIO_GRATIS)}. Bajo ese monto se cobran {formatearCLP(COSTO_DESPACHO)}.
              </p>

              <button
                type="submit"
                className="btn w-100 py-2 fw-bold text-white"
                style={{ backgroundColor: '#5b4b7a' }}
                disabled={enviando}
              >
                {enviando ? 'Procesando pago…' : 'Pagar y confirmar'}
              </button>

              <Link to="/carrito" className="btn btn-link w-100 mt-2 text-secondary">
                ← Volver al carrito
              </Link>
            </aside>
          </div>
        </form>
      )}
    </main>
  );
};
