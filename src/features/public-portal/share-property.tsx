"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";

export function ShareProperty({ title }: { title: string }) {
  const [message, setMessage] = useState("");
  const [manualUrl, setManualUrl] = useState("");

  async function share() {
    const url = new URL(window.location.pathname, window.location.origin).href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("Enlace copiado.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setManualUrl(url);
      setMessage("Puedes copiar el enlace de la ficha.");
    }
  }

  return (
    <div className="property-share">
      <button type="button" className="button outline" onClick={share}><Share2 size={16} aria-hidden="true" /> Compartir propiedad</button>
      {message && <p className="agent-note" role="status">{message}</p>}
      {manualUrl && (
        <div className="field">
          <label htmlFor="property-share-url">Enlace de la propiedad</label>
          <input id="property-share-url" type="url" value={manualUrl} readOnly onFocus={(event) => event.currentTarget.select()} />
        </div>
      )}
    </div>
  );
}
