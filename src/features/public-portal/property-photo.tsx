"use client";

import Image from "next/image";
import { useState } from "react";
import { ImageOff } from "lucide-react";

export function PropertyPhoto({ source, title, priority = false, demo }: {
  source: string | null;
  title: string;
  priority?: boolean;
  demo?: { src: string; alt: string };
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  let url: URL | undefined;

  if (source) {
    try {
      url = new URL(source);
    } catch {
      // Las direcciones inválidas muestran el mismo estado que una foto ausente.
    }
  }

  const imageUrl = url?.protocol === "https:" && !url.username && !url.password && source !== failedSource
    ? url.href
    : null;

  return (
    <div className="property-photo">
      {imageUrl ? (
        // Las fotos aportadas se cargan directamente, sin un proxy del servidor.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt={title} loading={priority ? "eager" : "lazy"} decoding="async"
          referrerPolicy="no-referrer" onError={() => setFailedSource(source)} />
      ) : !source && demo && demo.src !== failedSource ? (
        <>
          <Image src={demo.src} alt={demo.alt} fill
            sizes={priority ? "(max-width: 760px) 100vw, 68vw" : "(max-width: 540px) 100vw, (max-width: 1050px) 50vw, 25vw"}
            loading={priority ? "eager" : "lazy"} onError={() => setFailedSource(demo.src)} />
          <span className="illustration-label">Foto ilustrativa</span>
        </>
      ) : (
        <div className="photo-unavailable">
          <ImageOff size={26} strokeWidth={1.25} aria-hidden="true" />
          <span>Imagen no disponible</span>
        </div>
      )}
    </div>
  );
}
