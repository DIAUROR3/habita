export const SESSION_CHANGE_KEY = "habita:session-change";

export function announceSessionChange(change: "renewed" | "logout") {
  try {
    localStorage.setItem(SESSION_CHANGE_KEY, `${change}:${Date.now()}`);
    localStorage.removeItem(SESSION_CHANGE_KEY);
  } catch {
    // La cookie y la verificación en servidor siguen siendo la fuente de verdad.
  }
}

export function withSessionCookieLock<T>(action: () => Promise<T>) {
  return navigator.locks ? navigator.locks.request("habita:session-cookie", action) : action();
}
