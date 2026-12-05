import Link from "next/link";
import { CalendarCheck2, Clock3, ShieldCheck, Smartphone, Wallet, Zap } from "lucide-react";
import { Logo } from "@/components/Logo";
import { APP_CTA, APP_NAME, APP_TAGLINE, appUrl } from "@/lib/site";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: APP_NAME,
  description: APP_TAGLINE,
  url: appUrl(),
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  inLanguage: "es-AR",
  offers: { "@type": "Offer", price: "0", priceCurrency: "ARS" },
};

const steps = [
  { icon: CalendarCheck2, title: "Elige su horario", text: "Tu cliente entra a tu link y ve solo los turnos realmente libres." },
  { icon: Clock3, title: "Se bloquea 15 minutos", text: "Nadie más puede tomar ese horario mientras paga la seña." },
  { icon: Wallet, title: "Paga con Mercado Pago", text: "Al aprobarse el pago, el turno queda confirmado solo." },
];

const features = [
  { icon: ShieldCheck, title: "Cero reservas duplicadas", text: "Bloqueo transaccional en la base de datos: dos personas nunca se quedan con el mismo turno." },
  { icon: Zap, title: "Liberación instantánea", text: "Si no pagan en 15 minutos, el horario vuelve a estar disponible en el acto." },
  { icon: Smartphone, title: "Hecho para el celular", text: "Reserva en tres toques y recordatorios por WhatsApp listos para enviar." },
];

export default function Landing() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav aria-label="Principal" className="flex items-center gap-2">
          <Link href="/login" className="btn-ghost">Ingresar</Link>
          <Link href="/login" className="btn-primary hidden sm:inline-flex">Crear mi agenda</Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:pt-20">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface-elevated px-3 py-1 text-sm text-ink-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-status-confirmed" aria-hidden /> Seña con Mercado Pago incluida
          </p>
          <h1 className="max-w-3xl text-[2.6rem] font-extrabold leading-[1.04] sm:text-7xl">
            Turnos online con <span className="text-accent-primary">seña automática.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-ink-muted">
            Tus clientes reservan desde un link, pagan la seña y el turno se confirma solo. Si no pagan, el horario se libera. Sin plantones, sin mensajes de ida y vuelta.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/login" className="btn-primary h-12 px-6 text-base">{APP_CTA}</Link>
            <a href="#como-funciona" className="btn-secondary h-12 px-6 text-base">Cómo funciona</a>
          </div>

          <div className="card mt-14 grid max-w-3xl gap-0 overflow-hidden sm:grid-cols-[1.1fr_1fr]" aria-hidden>
            <div className="border-b border-border-subtle p-5 sm:border-b-0 sm:border-r">
              <p className="text-sm font-medium text-ink-muted">Martes 15 · Corte + barba</p>
              <div className="mt-4 grid grid-cols-3 gap-2 tabular-nums">
                {["10:00", "10:30", "11:00", "11:30", "12:00", "15:00"].map((t, i) => (
                  <span key={t} className={`rounded-xl border px-2 py-2.5 text-center text-sm font-semibold ${i === 2 ? "border-accent-primary bg-accent-primary text-white" : i === 1 ? "border-border-subtle bg-surface-sunken text-ink-faint line-through" : "border-border-subtle"}`}>{t}</span>
                ))}
              </div>
            </div>
            <div className="flex flex-col justify-center gap-3 p-5">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-ink-muted">Tu turno está bloqueado</span>
                <span className="text-2xl font-bold tabular-nums">12:47</span>
              </div>
              <div className="h-2 rounded-full bg-surface-sunken"><div className="h-full w-[85%] rounded-full bg-accent-primary" /></div>
              <span className="btn-primary mt-2">Pagar seña $ 3.000</span>
            </div>
          </div>
        </section>

        <section id="como-funciona" className="border-y border-border-subtle bg-surface-elevated">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <h2 className="text-3xl font-bold sm:text-4xl">Cómo funciona</h2>
            <ol className="mt-10 grid gap-8 sm:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title}>
                  <span className="text-sm font-semibold tabular-nums text-accent-primary">0{i + 1}</span>
                  <s.icon className="mt-3 h-6 w-6" aria-hidden />
                  <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-1 text-ink-muted">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-3xl font-bold sm:text-4xl">Pensado para que no te dejen plantado</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {features.map((f) => (
              <article key={f.title} className="card p-6">
                <f.icon className="h-6 w-6 text-accent-primary" aria-hidden />
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-1 text-ink-muted">{f.text}</p>
              </article>
            ))}
          </div>
          <div className="mt-14 rounded-2xl bg-ink p-8 text-surface sm:p-12">
            <h2 className="text-3xl font-bold">{APP_CTA}</h2>
            <p className="mt-2 max-w-lg text-surface/70">Creá tu agenda en minutos y compartí tu link por Instagram o WhatsApp.</p>
            <Link href="/login" className="btn mt-6 bg-surface text-ink hover:bg-white">Empezar gratis</Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-5 pb-10 text-sm text-ink-faint">© {new Date().getFullYear()} {APP_NAME}. {APP_TAGLINE}</footer>
    </>
  );
}
