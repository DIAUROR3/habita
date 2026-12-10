"use client";

import { useEffect, useState, type FormEvent } from "react";
import { commercialProfileSchema } from "@/features/auth/commercial-profile";
import { useUnsavedNavigation } from "@/features/auth/unsaved-navigation";
import { RequestError, usePropertyNotice } from "@/features/properties/property-feedback";
import { requestData } from "@/features/properties/property-api";

export function CommercialProfileForm({ initialPhone }: { initialPhone: string }) {
  const [saved, setSaved] = useState(initialPhone);
  const [phone, setPhone] = useState(initialPhone);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [failure, setFailure] = useState<unknown>();
  const notify = usePropertyNotice();
  const { setDirty } = useUnsavedNavigation();

  useEffect(() => () => setDirty(false), [setDirty]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFailure(undefined);
    const result = commercialProfileSchema.safeParse({ commercialPhone: phone });
    if (!result.success) {
      setError(result.error.issues[0].message);
      event.currentTarget.querySelector("input")?.focus();
      return;
    }
    setBusy(true);
    try {
      const data = await requestData<{ commercialPhone: string | null }>("/api/agent/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });
      const normalized = data.commercialPhone ?? "";
      setPhone(normalized);
      setSaved(normalized);
      setDirty(false);
      notify("Contacto comercial actualizado.");
    } catch (error) {
      setFailure(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="agent-panel editor-main commercial-profile" method="post" onSubmit={save} noValidate aria-busy={busy}>
      <h2>Contacto comercial</h2>
      <div className="field">
        <label htmlFor="commercial-phone">Teléfono comercial (opcional)</label>
        <input id="commercial-phone" name="commercialPhone" type="tel" autoComplete="tel" maxLength={40}
          value={phone} readOnly={busy} aria-invalid={Boolean(error)}
          aria-describedby={error ? "phone-help phone-error" : "phone-help"}
          onChange={(event) => {
            const value = event.target.value;
            setPhone(value);
            setDirty(value !== saved);
            setError("");
          }} />
        <p id="phone-help" className="agent-note">Al guardar un número, autorizas que se muestre en tus fichas públicas para llamadas y WhatsApp. Déjalo vacío para retirar el contacto.</p>
        {error && <p className="form-error" id="phone-error" role="alert">{error}</p>}
      </div>
      {failure !== undefined && <RequestError error={failure} />}
      <button className="button" type="submit" disabled={busy || phone === saved}>{busy ? "Guardando…" : "Guardar contacto"}</button>
    </form>
  );
}
