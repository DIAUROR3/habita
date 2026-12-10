import { demoPropertyPhoto } from "@/features/public-portal/demo-photos";
import { PropertyPhoto } from "@/features/public-portal/property-photo";
import { operationLabels, operationPriceLabels } from "./operation";
import { PropertyFeatures } from "./property-features";
import { PropertyPrices } from "./property-prices";
import { StatusBadge } from "./property-feedback";
import { formatAmount, formatDate, formatRate, statusLabels, type PrivateProperty } from "./property-api";

export function PropertyRecordHeading({ property }: { property: PrivateProperty }) {
  return (
    <header className="agent-heading">
      <div>
        <StatusBadge status={property.status} />
        <h1>{property.title}</h1>
        <p>{operationLabels[property.operationType]} · {property.category.name} · {property.zone}, {property.city}</p>
      </div>
    </header>
  );
}

export function PropertyRecord({ property }: { property: PrivateProperty }) {
  return (
    <>
      <div className="agent-detail-grid">
        <section className="agent-panel">
          <PropertyPhoto source={property.imageUrl} title={property.title} demo={demoPropertyPhoto(property)} />
          <h2>Descripción</h2>
          <p className="agent-description">{property.description}</p>
        </section>
        <section className="agent-panel">
          <h2>Datos de la propiedad</h2>
          <dl className="agent-facts">
            <div><dt>Agente</dt><dd>{property.agent.name}</dd></div>
            <div><dt>Categoría</dt><dd>{property.category.name}</dd></div>
            <div><dt>Ubicación</dt><dd>{property.zone}, {property.city}</dd></div>
            <div><dt>{operationPriceLabels[property.operationType]}</dt><dd><PropertyPrices priceUsd={property.priceUsd} priceBob={property.priceBob} operationType={property.operationType} /></dd></div>
            <div><dt>Monto original</dt><dd>{property.originalCurrency} {formatAmount.format(Number(property.originalAmount))}</dd></div>
            <div>
              <dt>{property.exchangeRateIsIllustrative ? "Tasa ilustrativa de demostración" : "Tipo de cambio histórico aplicado"}</dt>
              <dd>1 USD = {formatRate.format(Number(property.exchangeRate))} BOB</dd>
              <dd><time dateTime={property.exchangeRateAt}>{formatDate.format(new Date(property.exchangeRateAt))}</time></dd>
            </div>
            <div><dt>Última actualización</dt><dd><time dateTime={property.updatedAt}>{formatDate.format(new Date(property.updatedAt))}</time></dd></div>
            {property.publishedAt && (
              <div><dt>Fecha de publicación</dt><dd><time dateTime={property.publishedAt}>{formatDate.format(new Date(property.publishedAt))}</time></dd></div>
            )}
          </dl>
        </section>
      </div>
      <section className="agent-panel agent-history" aria-label="Características y ubicación">
        <PropertyFeatures property={property} />
      </section>
      <section className="agent-panel agent-history">
        <h2>Historial de estados</h2>
        {property.reviews.length ? (
          <ol className="agent-timeline">
            {property.reviews.map((review) => (
              <li key={review.id}>
                <p>{review.previousStatus ? `${statusLabels[review.previousStatus]} → ` : ""}<strong>{statusLabels[review.newStatus]}</strong></p>
                <p className="agent-event-meta">
                  <time dateTime={review.createdAt}>{formatDate.format(new Date(review.createdAt))}</time> · {review.actor.name} ({review.actor.role === "SUPERVISOR" ? "Supervisor" : "Agente"})
                </p>
                {review.observations && <p className="agent-description">{review.observations}</p>}
              </li>
            ))}
          </ol>
        ) : <p>Aún no hay cambios registrados.</p>}
      </section>
    </>
  );
}
