import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-bold text-lg tracking-tight" aria-label="Kupear, inicio">
      <span aria-hidden className="grid h-8 w-8 place-items-center rounded-[10px] bg-ink text-surface text-[15px] font-black">k</span>
      Kupear
    </Link>
  );
}
