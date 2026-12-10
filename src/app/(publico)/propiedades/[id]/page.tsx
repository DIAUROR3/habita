import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowLeft, CalendarDays, MapPin, MessageCircle, Phone } from "lucide-react";
import { AppointmentRequestForm } from "@/features/appointments/appointment-request-form";
import { appointmentDeadline, appointmentLocalDate } from "@/features/appointments/appointment-policy";
import { propertyIdSchema } from "@/features/properties/property.schema";
import { CurrencyPreference, PropertyPrices } from "@/features/properties/property-prices";
import { operationLabels, operationPriceLabels } from "@/features/properties/operation";
import { commercialContactLinks } from "@/features/auth/commercial-profile";
import { PropertyFeatures } from "@/features/properties/property-features";
import { ShareProperty } from "@/features/public-portal/share-property";
import { demoPropertyPhoto } from "@/features/public-portal/demo-photos";
import { PropertyPhoto } from "@/features/public-portal/property-photo";
import { AppError } from "@/server/http/errors";
import { getPublicProperty } from "@/server/properties/property.service";

export const dynamic = "force-dynamic";

const getProperty = cache(async (id: string) => {
  const parsed = propertyIdSchema.safeParse(id);
  if (!parsed.success) notFound();

  try {
    return await getPublicProperty(parsed.data);
  } catch (error) {
    if (error instanceof AppError && error.code === "PROPERTY_NOT_FOUND") notFound();
    throw error;
  }
});

export async function generateMetadata({ params }: PageProps<"/propiedades/[id]">): Promise<Metadata> {
  const { id } = await params;
  const property = await getProperty(id);
  return { title: property.title, description: property.description.slice(0, 160) };
}

const publicationDate = new Intl.DateTimeFormat("es-BO", {
  dateStyle: "long",
  timeZone: "America/La_Paz",
});

export default async function PropertyPage({ params }: PageProps<"/propiedades/[id]">) {
  const { id } = await params;
  const property = await getProperty(id);
  const phone = property.agent.commercialPhone;
  const contact = phone ? commercialContactLinks(phone) : null;
  const now = new Date();

  return (
    <article className="wrap detail">
      <Link className="text-link back-link" href="/propiedades"><ArrowLeft size={17} aria-hidden="true" /> Volver al catálogo</Link>
      <header className="detail-heading">
        <p className="eyebrow"><span className="bronze-line" /> {operationLabels[property.operationType]} · {property.category.name}</p>
        <h1>{property.title}</h1>
        <p className="location"><MapPin size={18} aria-hidden="true" /> {property.zone}, {property.city}</p>
      </header>
      <div className="detail-grid">
        <PropertyPhoto source={property.imageUrl} title={property.title} demo={demoPropertyPhoto(property)} priority />
        <aside className="detail-facts" aria-labelledby="facts-title">
          <h2 id="facts-title">Datos de la propiedad</h2>
          <dl>
            <div>
              <dt>{operationPriceLabels[property.operationType]}</dt>
              <dd><PropertyPrices priceUsd={property.priceUsd.toString()} priceBob={property.priceBob.toString()} operationType={property.operationType} /></dd>
              {property.exchangeRateIsIllustrative && <dd className="agent-note">Conversión ilustrativa de demostración.</dd>}
              <dd><CurrencyPreference /></dd>
            </div>

            {property.publishedAt && (
              <div><dt>Fecha de publicación</dt><dd><time dateTime={property.publishedAt.toISOString()}>{publicationDate.format(property.publishedAt)}</time></dd></div>
            )}
          </dl>
          <section className="commercial-contact">
            <h2>Contacto comercial</h2>
            <p>{property.agent.name}</p>
            {contact ? (
              <>
                <p className="agent-note">{phone}</p>
                <div className="contact-actions">
                  <a className="button" href={contact.call}><Phone size={16} aria-hidden="true" /> Llamar</a>
                  <a className="button outline" href={contact.whatsapp} target="_blank" rel="noopener noreferrer">
                    <MessageCircle size={16} aria-hidden="true" /> Contactar por WhatsApp
                  </a>
                </div>
              </>
            ) : <p className="agent-note">Contacto comercial no disponible.</p>}
          </section>
          <div className="contact-actions">
            <a className="button" href="#solicitar-visita"><CalendarDays size={16} aria-hidden="true" /> Solicitar visita</a>
          </div>
          <ShareProperty title={property.title} />
        </aside>
        <div className="property-description-stack">
          <PropertyFeatures property={{
            ...property,
            surfaceM2: property.surfaceM2?.toString() ?? null,
            latitude: property.latitude?.toString() ?? null,
            longitude: property.longitude?.toString() ?? null,
          }} />
          <section className="description">
            <h2>Descripción</h2>
            <p>{property.description}</p>
          </section>
          <AppointmentRequestForm propertyId={property.id} firstDate={appointmentLocalDate(now)}
            lastDate={appointmentLocalDate(appointmentDeadline(now))} />
        </div>
      </div>
    </article>
  );
}
