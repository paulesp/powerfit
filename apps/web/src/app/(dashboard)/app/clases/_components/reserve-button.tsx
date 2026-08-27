"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  bookClassAction,
  cancelBookingAction,
  type BookResult,
} from "../actions";

function Pending({ label, idle }: { label: string; idle: string }) {
  const { pending } = useFormStatus();
  return <>{pending ? label : idle}</>;
}

export function ReserveButton({
  sessionId,
  full,
}: {
  sessionId: string;
  full: boolean;
}) {
  const [state, action] = useActionState<BookResult, FormData>(
    bookClassAction,
    null,
  );

  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="session_id" value={sessionId} />
      <button
        type="submit"
        disabled={full}
        className="pressable rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-brand-foreground transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-muted"
      >
        {full ? "Sin cupo" : <Pending idle="Reservar" label="Reservando…" />}
      </button>
      {state?.error && (
        <span className="max-w-40 text-right text-[11px] text-danger">
          {state.error}
        </span>
      )}
    </form>
  );
}

export function CancelButton({ bookingId }: { bookingId: string }) {
  const [state, action] = useActionState<BookResult, FormData>(
    cancelBookingAction,
    null,
  );

  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="booking_id" value={bookingId} />
      <button
        type="submit"
        className="pressable rounded-full border border-border px-4 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-surface hover:text-foreground"
      >
        <Pending idle="Cancelar" label="Cancelando…" />
      </button>
      {state?.error && (
        <span className="text-[11px] text-danger">{state.error}</span>
      )}
    </form>
  );
}
