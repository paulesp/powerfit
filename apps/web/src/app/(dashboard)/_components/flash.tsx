/** Mensaje de resultado tras una acción (?msg= / ?err=). */
export function Flash({ msg, err }: { msg?: string; err?: string }) {
  if (!msg && !err) return null;
  return (
    <p
      role="status"
      className={
        "mt-5 rounded-xl border px-4 py-3 text-sm " +
        (err
          ? "border-danger/40 bg-danger/10 text-danger"
          : "border-success/40 bg-success/10 text-success")
      }
    >
      {err ?? msg}
    </p>
  );
}
