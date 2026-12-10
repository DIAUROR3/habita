"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { announceSessionChange, withSessionCookieLock } from "./session-browser";
import { useUnsavedNavigation } from "./unsaved-navigation";

export function LogoutButton() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const { confirmLeave, setDirty } = useUnsavedNavigation();

  async function logout() {
    if (pending || !confirmLeave()) return;
    setPending(true);
    setFailed(false);

    try {
      const response = await withSessionCookieLock(() => fetch("/api/auth/logout", { method: "POST" }));
      if (response.ok) {
        announceSessionChange("logout");
        setDirty(false);
        window.location.replace("/login");
        return;
      }
    } catch {
      // El aviso permite reintentar cuando se restablezca la conexión.
    }

    setPending(false);
    setFailed(true);
  }

  return (
    <div className="logout">
      <button className="button outline" type="button" onClick={logout} disabled={pending}>
        <LogOut size={17} aria-hidden="true" />
        {pending ? "Cerrando sesión…" : "Cerrar sesión"}
      </button>
      {failed && <p className="form-error" role="alert">No pudimos cerrar la sesión. Inténtalo de nuevo.</p>}
    </div>
  );
}
