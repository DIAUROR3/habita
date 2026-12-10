"use client";

import { useState, type SubmitEvent } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { loginSchema } from "./auth.schema";

type FieldErrors = Partial<Record<"email" | "password", string>>;
const loginErrors: Partial<Record<number, string>> = {
  401: "Correo electrónico o contraseña incorrectos.",
  403: "No se pudo autorizar la solicitud. Vuelve a abrir HABITA e inténtalo de nuevo.",
  422: "Revisa el correo electrónico y la contraseña.",
  429: "Demasiados intentos. Espera unos minutos antes de volver a intentar.",
};

export function LoginForm() {
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [fields, setFields] = useState<FieldErrors>({});
  const [error, setError] = useState("");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const credentials = loginSchema.safeParse({ email: data.get("email"), password: data.get("password") });
    setError("");

    if (!credentials.success) {
      const { fieldErrors } = credentials.error.flatten();
      setFields({ email: fieldErrors.email?.[0], password: fieldErrors.password?.[0] });
      form.querySelector<HTMLElement>(fieldErrors.email ? "#login-email" : "#login-password")?.focus();
      return;
    }

    setFields({});
    setPending(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials.data),
      });

      if (response.ok) {
        window.location.replace("/dashboard");
        return;
      }

      setError(loginErrors[response.status] ?? "No pudimos iniciar sesión. Inténtalo de nuevo.");
    } catch {
      setError("No pudimos conectar con HABITA. Comprueba tu conexión e inténtalo de nuevo.");
    }

    setPending(false);
  }

  return (
    <form className="login-form" method="post" onSubmit={handleSubmit} noValidate aria-busy={pending}>
      <div className="field">
        <label htmlFor="login-email">Correo electrónico</label>
        <input id="login-email" name="email" type="email" autoComplete="username" maxLength={254} required
          aria-invalid={Boolean(fields.email)} aria-describedby={fields.email ? "email-error" : undefined} readOnly={pending} />
        {fields.email && <p className="form-error" id="email-error">{fields.email}</p>}
      </div>
      <div className="field">
        <label htmlFor="login-password">Contraseña</label>
        <div className="password-field">
          <input id="login-password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" required
            aria-invalid={Boolean(fields.password)} aria-describedby={fields.password ? "password-error" : undefined} readOnly={pending} />
          <button type="button" className="password-toggle" onClick={() => setVisible(!visible)}
            aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} aria-controls="login-password">
            {visible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
          </button>
        </div>
        {fields.password && <p className="form-error" id="password-error">{fields.password}</p>}
      </div>
      {error && <p className="form-error auth-error" role="alert">{error}</p>}
      <button className="button" type="submit" disabled={pending}>
        {pending ? "Iniciando sesión…" : "Iniciar sesión"}
        <ArrowRight size={18} aria-hidden="true" />
      </button>
    </form>
  );
}
