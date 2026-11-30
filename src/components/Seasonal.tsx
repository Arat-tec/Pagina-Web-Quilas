import { useEffect, useRef, useState } from "react";
import type { Content } from "@/lib/content";

/**
 * Sección de temporada (Xantolo, Navidad, etc.). Mismo patrón apilado que
 * About.tsx: texto centrado arriba, video (o foto) a todo el ancho abajo.
 *
 * PARA CAMBIAR DE FESTIVIDAD:
 *   - Texto (eyebrow, título, párrafos, fechas, alt): edítalo en content.ts → `seasonal`.
 *   - Video: pon el nuevo en src/assets/temporada.mp4 (mismo nombre). Se
 *     reproduce en bucle, sin sonido ni controles, y solo mientras la sección
 *     está en pantalla; no se descarga hasta que la sección está cerca.
 *     Conviene que sea corto (5–15 s) y ligero (< ~5 MB).
 *   - Foto: src/assets/temporada.jpg (mismo nombre). Si hay video, la foto se
 *     usa como poster (lo que se ve mientras carga) y como respaldo para
 *     quien tiene activado "reducir movimiento". Si no hay video, se muestra
 *     la foto sola.
 *   - Ambos archivos son opcionales: se cargan con import.meta.glob, así que
 *     el build no se rompe si falta alguno. Sin ninguno queda solo el marco.
 *   - Se recortan con object-cover: en móvil el marco es vertical (4/5) y en
 *     sm+ es 16/9.
 *   - El id ("temporada") es fijo para no romper el ancla del navbar.
 */

// Devuelven {} si el archivo no existe (no rompe el build).
const videoModules = import.meta.glob<string>("../assets/temporada.mp4", {
  eager: true,
  query: "?url",
  import: "default",
});
const imageModules = import.meta.glob<string>("../assets/temporada.jpg", {
  eager: true,
  query: "?url",
  import: "default",
});
const seasonalVideo: string | undefined = Object.values(videoModules)[0];
const seasonalImage: string | undefined = Object.values(imageModules)[0];

export function Seasonal({ t }: { t: Content }) {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  // false en el prerender y hasta comprobar prefers-reduced-motion en el
  // cliente: así el HTML inicial muestra la foto y no hay desajuste al hidratar.
  const [allowVideo, setAllowVideo] = useState(false);

  useEffect(() => {
    if (!seasonalVideo) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAllowVideo(!mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const showVideo = Boolean(seasonalVideo) && allowVideo;
  // El video no se descarga hasta que la sección se acerca a la pantalla
  // (sin `src` el navegador no baja nada, aunque tenga autoPlay).
  const [loadVideo, setLoadVideo] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!showVideo || !section) return;

    // Empieza a descargar ~600 px antes de llegar a la sección (una sola vez).
    const loader = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setLoadVideo(true);
          loader.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    // Reproduce solo con la sección visible (umbral 0.25); pausa al salir.
    const player = new IntersectionObserver(
      ([entry]) => setVisible(Boolean(entry?.isIntersecting)),
      { threshold: 0.25 },
    );
    loader.observe(section);
    player.observe(section);
    return () => {
      loader.disconnect();
      player.disconnect();
    };
  }, [showVideo]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    // React no siempre escribe `muted` en el HTML; sin él iOS bloquea el autoplay.
    video.muted = true;
    if (loadVideo && visible) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [showVideo, loadVideo, visible]);

  return (
    <section
      ref={sectionRef}
      id="temporada"
      className="scroll-mt-20 bg-background py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
            {t.seasonal.eyebrow}
          </p>
          {/* h2 ya hereda font-display italic del @layer base */}
          <h2 className="mt-3 text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
            {t.seasonal.title}
          </h2>
          {t.seasonal.body.map((paragraph) => (
            <p key={paragraph} className="mt-4 text-base text-muted-foreground sm:text-lg">
              {paragraph}
            </p>
          ))}
          {/* Fechas: texto informativo con apariencia de link destacado (no es un link). */}
          <p className="mt-6 text-xs font-semibold tracking-[0.2em] text-foreground uppercase underline underline-offset-4">
            {t.seasonal.dates}
          </p>
        </div>

        <div className="mt-10 overflow-hidden rounded-3xl bg-secondary sm:mt-14">
          {/* Marco: vertical (4/5) en móvil, 16/9 en sm+. */}
          <div className="aspect-[4/5] w-full sm:aspect-16/9">
            {showVideo ? (
              <video
                ref={videoRef}
                src={loadVideo ? seasonalVideo : undefined}
                poster={seasonalImage}
                aria-label={t.seasonal.alt}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                className="size-full object-cover"
              />
            ) : seasonalImage ? (
              <img
                src={seasonalImage}
                alt={t.seasonal.alt}
                width={1920}
                height={1080}
                loading="lazy"
                decoding="async"
                className="size-full object-cover"
              />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
