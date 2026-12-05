import type { BookingStatus } from "@/lib/types";

const MAP: Record<BookingStatus, { label: string; cls: string; dot: string }> = {
  confirmed: { label: "Confirmado", cls: "bg-status-confirmed-bg text-status-confirmed", dot: "bg-status-confirmed" },
  pending: { label: "Bloqueado · esperando seña", cls: "bg-status-pending-bg text-status-pending", dot: "bg-status-pending animate-pulse" },
  expired: { label: "Vencido", cls: "bg-status-expired-bg text-status-expired", dot: "bg-status-expired" },
  cancelled: { label: "Cancelado", cls: "bg-status-cancelled-bg text-status-cancelled", dot: "bg-status-cancelled" },
};

export function StatusBadge({ status, compact = false }: { status: BookingStatus; compact?: boolean }) {
  const m = MAP[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${m.cls}`}>
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
      {compact && status === "pending" ? "Bloqueado" : m.label}
    </span>
  );
}
