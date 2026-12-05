import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-6">
      <Logo />
      <h1 className="text-3xl font-bold">No encontramos esta página</h1>
      <p className="text-ink-muted">Puede que el link esté mal escrito o que el negocio haya cambiado su dirección.</p>
      <Link href="/" className="btn-primary">Ir al inicio</Link>
    </main>
  );
}
