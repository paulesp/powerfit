"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  signInAction,
  signUpAction,
  type AuthState,
} from "@/app/(auth)/actions";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="pressable mt-1 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand-hover disabled:opacity-60"
    >
      {pending ? "Un momento…" : label}
    </button>
  );
}

const field =
  "rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none transition-colors placeholder:text-muted focus:border-brand";

export function EmailAuthForm({
  mode,
  next = "/app",
  plan,
}: {
  mode: "signin" | "signup";
  next?: string;
  plan?: string;
}) {
  const action = mode === "signin" ? signInAction : signUpAction;
  const [state, formAction] = useActionState<AuthState, FormData>(action, null);

  return (
    <form action={formAction} className="flex flex-col gap-2.5">
      {mode === "signup" && (
        <input
          name="full_name"
          type="text"
          autoComplete="name"
          placeholder="Nombre completo"
          className={field}
          required
        />
      )}
      <input
        name="email"
        type="email"
        autoComplete="email"
        placeholder="tucorreo@ejemplo.com"
        className={field}
        required
      />
      <input
        name="password"
        type="password"
        autoComplete={mode === "signin" ? "current-password" : "new-password"}
        placeholder={mode === "signin" ? "Contraseña" : "Contraseña (mín. 8)"}
        className={field}
        required
        minLength={mode === "signup" ? 8 : undefined}
      />
      <input type="hidden" name="next" value={next} />
      {plan && <input type="hidden" name="plan" value={plan} />}

      <SubmitButton label={mode === "signin" ? "Ingresar" : "Crear cuenta"} />

      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      {state?.message && (
        <p className="rounded-lg bg-surface p-3 text-sm text-success">
          {state.message}
        </p>
      )}
    </form>
  );
}
