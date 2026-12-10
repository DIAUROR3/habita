"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";

export function PropertyPhoto({ source, title, priority = false }: {
  source: string | null;
  title: string;
  priority?: boolean;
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
      ) : (
        <div className="photo-unavailable">
          <ImageOff size={26} strokeWidth={1.25} aria-hidden="true" />
          <span>Imagen no disponible</span>
        </div>
      )}
    </div>
  );
}
