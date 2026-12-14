import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';

export const Home = () => {
  const videoRef = useRef(null);
  const [reproduciendo, setReproduciendo] = useState(false);

  // La miniatura se ve primero; el video parte recién cuando lo clickean
  const reproducirVideo = () => {
    const video = videoRef.current;
    if (video && video.paused) {
      video.play().then(() => setReproduciendo(true)).catch(() => {});
    }
  };

  return (
    <main className="inicio-contenido">
      <section className="bloque-presentacion" aria-labelledby="titulo-presentacion">
        <div className="presentacion-texto">
          <h1 id="titulo-presentacion">🥕 Sobre nosotros</h1>
          <p>En <strong>MachanStore</strong> entendemos la emoción de conseguir lo que buscas.</p>
          <p>Somos un grupo de jóvenes entusiastas de la compra y venta de artículos, especialmente de productos de Umamusume.</p>
          <p className="fw-bold mt-3">
            ¿Quieres saber como funciona el flujo de cliente de MachanStore?
            <br />
            Haz click en este video ! ˚₊ · »-♡→
          </p>
        </div>
        <div className="marco-imagen marco-imagen-presentacion">
          <div className="video-presentacion">
            <video
              ref={videoRef}
              src="/videos/machanstore-flow.mp4"
              poster="/videos/machanstore-flow-poster.jpg"
              controls={reproduciendo}
              preload="metadata"
              muted
              loop
              playsInline
              onClick={reproducirVideo}
              aria-label="Video de MachanStore (clic para reproducir)"
            />
            {!reproduciendo && (
              <span className="video-play-icon" aria-hidden="true">
                <svg viewBox="0 0 64 64" width="64" height="64" focusable="false">
                  <circle cx="32" cy="32" r="30" fill="rgba(0, 0, 0, 0.45)" />
                  <path d="M26 21 L46 32 L26 43 Z" fill="#ffffff" />
                </svg>
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="noticias-inicio" aria-labelledby="titulo-noticias">
        <h2 id="titulo-noticias">🥕 UmaNews 🥕</h2>
        <div className="noticias-grid">
          <article className="noticia-inicio">
            <Link to="/blog" className="text-decoration-none text-dark">
              <div className="marco-imagen marco-imagen-noticia">
                <img src="images/RIPNakayamaFesta.webp" alt="Noticia sobre Nakayama Festa" className="img-fluid" />
              </div>
              <h3>RIP Nakayama Festa</h3>
            </Link>
          </article>
          <article className="noticia-inicio">
            <Link to="/blog" className="text-decoration-none text-dark">
              <div className="marco-imagen marco-imagen-noticia">
                <img src="images/BannerAstonMachan.jpg" alt="Nuevo banner de Aston Machan" className="img-fluid" />
              </div>
              <h3>Nuevo banner de Aston Machan</h3>
            </Link>
          </article>
        </div>
      </section>
    </main>
  );
};