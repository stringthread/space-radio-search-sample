export function Notice({ message }: { message: string }) {
  return <div className={`notice${message ? " visible" : ""}`} role="status" aria-live="polite">{message}</div>;
}
