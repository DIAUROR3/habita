"use client";

import { useEffect, useRef, useState } from "react";
import { SESSION_WARNING_SECONDS, type SessionTiming } from "./session-policy";
import { announceSessionChange, SESSION_CHANGE_KEY, withSessionCookieLock } from "./session-browser";
import { useUnsavedNavigation } from "./unsaved-navigation";

const warningMs = SESSION_WARNING_SECONDS * 1000;
const activityIntervalMs = 10_000;

export function SessionMonitor({ initial }: { initial: SessionTiming }) {
  const [warning, setWarning] = useState<"idle" | "absolute" | null>(null);
  const [renewing, setRenewing] = useState(false);
  const [failed, setFailed] = useState(false);
  const continueSession = useRef<() => void>(() => {});
  const { setDirty } = useUnsavedNavigation();

  useEffect(() => {
    let deadline = 0;
    let absoluteLimit = false;
    let latest = -1;
    let lastAttempt = Date.now();
    let active = true;
    let busy = false;
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();

    function leave(expired: boolean) {
      active = false;
      clearTimeout(timer);
      setDirty(false);
      window.location.replace(expired ? "/login?sesion=expirada" : "/login");
    }

    function apply(timing: SessionTiming) {
      if (!active || timing.serverTime < latest) return;
      latest = timing.serverTime;
      deadline = Date.now() + timing.expiresAt - timing.serverTime;
      absoluteLimit = timing.expiresAt === timing.absoluteExpiresAt;
      schedule();
    }

    function schedule() {
      clearTimeout(timer);
      const untilExpiry = deadline - Date.now();
      if (untilExpiry <= 0) {
        void sync(true);
        return;
      }
      if (untilExpiry <= warningMs) {
        setWarning(absoluteLimit ? "absolute" : "idle");
        timer = setTimeout(schedule, untilExpiry);
      } else {
        setWarning(null);
        setFailed(false);
        timer = setTimeout(schedule, untilExpiry - warningMs);
      }
    }

    async function sync(atDeadline = false) {
      try {
        const response = await withSessionCookieLock(() => fetch("/api/auth/session", { cache: "no-store", signal: controller.signal }));
        if (!active) return;
        if (response.status === 401) {
          leave(true);
          return;
        }
        if (!response.ok) throw new Error();
        const { data }: { data: SessionTiming } = await response.json();
        if (data.expiresAt <= data.serverTime) {
          leave(true);
          return;
        }
        apply(data);
      } catch {
        if (active && atDeadline && deadline <= Date.now()) leave(true);
      }
    }

    async function renew(explicit: boolean) {
      const now = Date.now();
      const remaining = deadline - now;
      if (!active || busy || absoluteLimit || remaining <= 0 ||
        (!explicit && (remaining <= warningMs || now - lastAttempt < activityIntervalMs))) return;

      busy = true;
      lastAttempt = now;
      if (explicit) {
        setRenewing(true);
        setFailed(false);
      }

      try {
        const response = await withSessionCookieLock(() => fetch("/api/auth/session", { method: "POST", signal: controller.signal }));
        if (!active) return;
        if (response.status === 401) {
          leave(true);
          return;
        }
        if (!response.ok) throw new Error();
        const { data }: { data: SessionTiming } = await response.json();
        apply(data);
        announceSessionChange("renewed");
      } catch {
        if (active && explicit) setFailed(true);
      } finally {
        busy = false;
        if (active && explicit) setRenewing(false);
      }
    }

    function onActivity(event: Event) {
      if (event.isTrusted && (!(event instanceof KeyboardEvent) || !event.repeat)) void renew(false);
    }

    function onVisibility() {
      if (document.visibilityState === "visible") void sync();
    }

    function onStorage(event: StorageEvent) {
      if (event.key !== SESSION_CHANGE_KEY || !event.newValue) return;
      if (event.newValue.startsWith("logout:")) leave(false);
      if (event.newValue.startsWith("renewed:")) void sync();
    }

    continueSession.current = () => void renew(true);
    const startup = setTimeout(() => apply(initial), 0);
    window.addEventListener("pointerdown", onActivity);
    window.addEventListener("keydown", onActivity);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      active = false;
      controller.abort();
      clearTimeout(startup);
      clearTimeout(timer);
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [initial, setDirty]);

  if (!warning) return null;

  return (
    <div className="session-warning" aria-label="Aviso de sesión">
      <p role="alert">{warning === "absolute"
        ? "Alcanzarás el límite de 8 horas en menos de un minuto. Guarda tu trabajo y vuelve a iniciar sesión."
        : "Tu sesión está por vencer por inactividad. Selecciona Continuar sesión para seguir trabajando."}</p>
      {warning === "idle" && <button className="button" type="button" onClick={() => continueSession.current()} disabled={renewing}>
        {renewing ? "Renovando…" : "Continuar sesión"}
      </button>}
      {failed && <p className="form-error" role="alert">No pudimos renovar la sesión. Inténtalo de nuevo.</p>}
    </div>
  );
}
