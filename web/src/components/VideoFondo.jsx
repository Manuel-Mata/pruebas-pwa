import { useEffect, useRef, useState } from 'react';
import { IconPlay, IconPause } from './Icons';

/**
 * Fondo de video reutilizable (Login / Inicio).
 * - Respeta prefers-reduced-motion: muestra imagen fija + botón para activar el video manualmente.
 * - Control de pausa/reproducción visible en todo momento.
 * - Si el video falla al cargar (archivo ausente), cae a un fondo con gradiente.
 * - expandOnScroll: el contenedor crece sutilmente (escala + bordes) conforme se hace scroll sobre él.
 */
export default function VideoFondo({
  src,
  poster,
  className = '',
  overlay = true,
  expandOnScroll = false,
  children,
}) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [activarManual, setActivarManual] = useState(false);
  const [pausado, setPausado] = useState(false);
  const [videoFallo, setVideoFallo] = useState(false);
  const [progreso, setProgreso] = useState(0);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mql.matches);
    const handler = (e) => setReducedMotion(e.matches);
    mql.addEventListener?.('change', handler);
    return () => mql.removeEventListener?.('change', handler);
  }, []);

  const mostrarVideo = Boolean(src) && !videoFallo && (!reducedMotion || activarManual);

  useEffect(() => {
    if (!expandOnScroll) return undefined;
    const el = containerRef.current;
    if (!el) return undefined;

    let ticking = false;
    function calcular() {
      ticking = false;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // progreso 0 cuando el tope del contenedor está en la parte baja de la pantalla,
      // progreso 1 cuando ya se desplazó una pantalla completa hacia arriba.
      const avance = 1 - Math.min(Math.max(rect.top / vh, 0), 1);
      setProgreso(avance);
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(calcular);
      }
    }
    calcular();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [expandOnScroll]);

  function togglePausa() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setPausado(false);
    } else {
      v.pause();
      setPausado(true);
    }
  }

  const escalaExtra = expandOnScroll ? 1 + progreso * 0.08 : 1;
  const radioExtra = expandOnScroll ? Math.max(28 - progreso * 28, 0) : 0;

  return (
    <div
      ref={containerRef}
      className={`video-fondo-contenedor ${className}`}
      style={expandOnScroll ? { borderRadius: `${radioExtra}px` } : undefined}
    >
      <div
        className="video-fondo-capa"
        style={expandOnScroll ? { transform: `scale(${escalaExtra})` } : undefined}
      >
        {mostrarVideo ? (
          <video
            ref={videoRef}
            className="video-fondo-media"
            src={src}
            poster={poster}
            autoPlay
            loop
            muted
            playsInline
            onError={() => setVideoFallo(true)}
          />
        ) : poster ? (
          <img className="video-fondo-media" src={poster} alt="" aria-hidden="true" />
        ) : (
          <div className="video-fondo-gradiente" aria-hidden="true" />
        )}
        {overlay && <div className="video-fondo-overlay" />}
      </div>

      {mostrarVideo && (
        <button
          type="button"
          className="video-fondo-control-pausa"
          onClick={togglePausa}
          aria-label={pausado ? 'Reproducir video de fondo' : 'Pausar video de fondo'}
          title={pausado ? 'Reproducir' : 'Pausar'}
        >
          {pausado ? <IconPlay size={14} /> : <IconPause size={14} />}
        </button>
      )}

      {!mostrarVideo && reducedMotion && Boolean(src) && !videoFallo && (
        <button
          type="button"
          className="video-fondo-activar-btn"
          onClick={() => setActivarManual(true)}
        >
          <IconPlay size={13} /> Activar animación de fondo
        </button>
      )}

      <div className="video-fondo-contenido">{children}</div>
    </div>
  );
}
