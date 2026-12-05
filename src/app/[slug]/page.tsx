import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { MapPin } from "lucide-react";
import { Logo } from "@/components/Logo";
import { createPublicClient } from "@/lib/supabase/server";
import { APP_NAME, appUrl } from "@/lib/site";
import { WEEKDAYS } from "@/lib/time";
import type { Business, Schedule, Service } from "@/lib/types";
import { BookingFlow } from "./BookingFlow";

export const revalidate = 60;

const getData = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{3,48}$/.test(slug)) return null;
  const supabase = createPublicClient();
  const { data: business } = await supabase.from("businesses").select("*").eq("slug", slug).maybeSingle<Business>();
  if (!business) return null;
  const [{ data: services }, { data: schedules }] = await Promise.all([
    supabase.from("services").select("*").eq("business_id", business.id).eq("active", true).order("price"),
    supabase.from("schedules").select("*").eq("business_id", business.id).order("weekday").order("start_time"),
  ]);
  return { business, services: (services ?? []) as Service[], schedules: (schedules ?? []) as Schedule[] };
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getData(slug);
  if (!data) return { title: "Negocio no encontrado", robots: { index: false } };
  const { business: b, services } = data;
  const title = `Reservá turno en ${b.name}${b.city ? ` · ${b.city}` : ""}`;
  const description =
    b.description?.slice(0, 155) ||
    `Turnos online en ${b.name}: ${services.slice(0, 3).map((s) => s.name).join(", ")}. Reservá y pagá la seña en segundos.`;
  return {
    title,
    description,
    alternates: { canonical: `/${b.slug}` },
    openGraph: { title, description, url: appUrl(`/${b.slug}`), type: "website", siteName: APP_NAME },
  };
}

function hours(schedules: Schedule[]) {
  return schedules.map((s) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: `https://schema.org/${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][s.weekday]}`,
    opens: s.start_time.slice(0, 5),
    closes: s.end_time.slice(0, 5),
  }));
}

export default async function BusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getData(slug);
  if (!data) notFound();
  const { business: b, services, schedules } = data;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": appUrl(`/${b.slug}#business`),
    name: b.name,
    description: b.description ?? undefined,
    url: appUrl(`/${b.slug}`),
    telephone: b.phone ?? undefined,
    address: b.address ? { "@type": "PostalAddress", streetAddress: b.address, addressLocality: b.city ?? undefined, addressCountry: "AR" } : undefined,
    openingHoursSpecification: hours(schedules),
    makesOffer: services.map((s) => ({
      "@type": "Offer",
      price: Number(s.price).toFixed(2),
      priceCurrency: "ARS",
      itemOffered: { "@type": "Service", name: s.name, description: s.description ?? undefined, provider: { "@id": appUrl(`/${b.slug}#business`) } },
    })),
    potentialAction: { "@type": "ReserveAction", target: appUrl(`/${b.slug}`) },
  };

  const days = [...new Set(schedules.map((s) => s.weekday))];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="mx-auto max-w-xl px-5 pb-40 pt-6">
        <header>
          <h1 className="text-3xl font-bold leading-tight">{b.name}</h1>
          {b.description && <p className="mt-2 text-ink-muted">{b.description}</p>}
          {(b.address || b.city) && (
            <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-muted">
              <MapPin className="h-4 w-4" aria-hidden /> {[b.address, b.city].filter(Boolean).join(", ")}
            </p>
          )}
          {days.length > 0 && <p className="mt-1 text-sm text-ink-faint">Atiende: {days.map((d) => WEEKDAYS[d].slice(0, 3)).join(" · ")}</p>}
        </header>

        {services.length === 0 || schedules.length === 0 ? (
          <section className="card mt-8 p-6 text-center">
            <h2 className="font-semibold">Todavía no hay turnos publicados</h2>
            <p className="mt-1 text-sm text-ink-muted">Este negocio está configurando su agenda. Volvé a intentar más tarde.</p>
          </section>
        ) : (
          <BookingFlow business={{ id: b.id, slug: b.slug, name: b.name }} services={services} openWeekdays={days} />
        )}
      </main>
      <footer className="mx-auto max-w-xl px-5 pb-28 text-center text-xs text-ink-faint">
        Agenda online por <Logo href="/" />
      </footer>
    </>
  );
}
