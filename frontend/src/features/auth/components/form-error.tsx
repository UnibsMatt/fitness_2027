export function FormError({ error }: { error: Error | null }) {
  if (!error) return null;
  return <p role="alert" className="rounded-control border border-destructive px-3 py-2.5 text-sm">{error.message}</p>;
}
