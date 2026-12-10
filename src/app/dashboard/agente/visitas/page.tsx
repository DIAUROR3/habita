import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { requireDashboardUser } from "@/features/auth/dashboard-session";
import { commercialContactLinks } from "@/features/auth/commercial-profile";
import { AppointmentActions } from "@/features/appointments/appointment-actions";
import { appointmentDateTime, appointmentModalityLabels, appointmentStatusLabels } from "@/features/appointments/appointment-display";
import { appointmentQuerySchema } from "@/features/appointments/appointment.schema";
import { AppointmentStatus } from "@/generated/prisma/enums";
import { APPOINTMENTS_PER_PAGE, getAppointmentInbox } from "@/server/appointments/appointment.service";

export const metadata: Metadata = { title: "Mis visitas" };
const path = "/dashboard/agente/visitas";

export default async function AppointmentInbox({ searchParams }: PageProps<"/dashboard/agente/visitas">) {
  const agent = await requireDashboardUser("AGENT");
  const raw = await searchParams;
  const result = appointmentQuerySchema.safeParse({
    search: raw.search, status: raw.status || undefined, modality: raw.modality || undefined,
    date: raw.date || undefined, page: raw.page,
  });
  if (!result.success) {
    return (
      <section className="dashboard-home agent-page appointment-inbox">
        <h1>Mis visitas</h1>
        <div className="agent-error"><p>Los filtros de la URL son inválidos.</p><Link href={path} className="text-link">Restablecer filtros</Link></div>
      </section>
    );
  }

  const query = result.data;
  const { items, total, totals } = await getAppointmentInbox(agent.id, query);
  const pages = Math.min(Math.ceil(total / APPOINTMENTS_PER_PAGE), 10000);
  const referenceTime = new Date().toISOString();

  function href(page: number, status = query.status) {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (query.search) params.set("search", query.search);
    if (query.modality) params.set("modality", query.modality);
    if (query.date) params.set("date", query.date);
    if (page > 1) params.set("page", String(page));
    return params.size ? `${path}?${params}` : path;
  }

  return (
    <section className="dashboard-home agent-page appointment-inbox">
      <header className="agent-heading"><h1>Mis visitas</h1></header>
      <section className="agent-overview" aria-label="Visitas por estado">
        <ul className="agent-indicators appointment-indicators">
          {Object.values(AppointmentStatus).map((status) => (
            <li key={status}><Link href={href(1, status)} aria-current={query.status === status ? "true" : undefined}><span>{appointmentStatusLabels[status]}</span><strong>{totals.get(status) ?? 0}</strong></Link></li>
          ))}
        </ul>
      </section>
      <section className="agent-list-section" aria-labelledby="appointment-inbox-title">
        <h2 id="appointment-inbox-title">Solicitudes de visita</h2>
        <Form action={path} className="agent-filters appointment-filters" key={href(query.page)}>
          <div className="field">
            <label htmlFor="visit-search">Buscar por propiedad</label>
            <input id="visit-search" name="search" type="search" maxLength={160} defaultValue={query.search} />
          </div>
          <div className="field">
            <label htmlFor="visit-status">Estado</label>
            <select id="visit-status" name="status" defaultValue={query.status ?? ""}>
              <option value="">Todos los estados</option>
              {Object.entries(appointmentStatusLabels).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="visit-modality">Modalidad</label>
            <select id="visit-modality" name="modality" defaultValue={query.modality ?? ""}>
              <option value="">Todas las modalidades</option>
              {Object.entries(appointmentModalityLabels).map(([modality, label]) => <option key={modality} value={modality}>{label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="visit-date">Fecha en La Paz</label>
            <input id="visit-date" name="date" type="date" defaultValue={query.date} />
          </div>
          <button className="button" type="submit"><Search size={17} aria-hidden="true" /> Buscar</button>
        </Form>
        <div className="agent-results">
          <p>{total} {total === 1 ? "visita" : "visitas"}</p>
          {(query.search || query.status || query.modality || query.date) && <Link className="text-link" href={path}>Limpiar filtros</Link>}
        </div>
        {items.length ? (
          <ul className="appointment-list">
            {items.map((visit) => {
              const contact = commercialContactLinks(visit.visitorPhone);
              const scheduledAt = visit.scheduledAt.toISOString();
              return (
                <li key={visit.id} className="agent-panel appointment-card">
                  <div>
                    <span className="property-status" data-status={visit.status}>{appointmentStatusLabels[visit.status]}</span>
                    <h3>{visit.property.title}</h3>
                    <p><time dateTime={scheduledAt}>{appointmentDateTime.format(visit.scheduledAt)}</time> · {appointmentModalityLabels[visit.modality]}</p>
                    {visit.message && <p className="appointment-message">{visit.message}</p>}
                  </div>
                  <div>
                    <p><strong>{visit.visitorName}</strong></p>
                    <p>{visit.visitorEmail}</p>
                    <p className="agent-note">{visit.visitorPhone}</p>
                    {contact && (
                      <div className="contact-actions">
                        <a className="text-link" href={contact.call}>Llamar</a>
                        <a className="text-link" href={contact.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                      </div>
                    )}
                  </div>
                  <AppointmentActions id={visit.id} status={visit.status} scheduledAt={scheduledAt} referenceTime={referenceTime} />
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="agent-table-state">
            <p>{total ? "No hay visitas en esta página." : query.search || query.status || query.modality || query.date ? "Ninguna visita coincide con los filtros." : "Todavía no has recibido solicitudes de visita."}</p>
            {total > 0 && <Link className="text-link" href={href(1)}>Ir a la primera página</Link>}
          </div>
        )}
        {pages > 1 && query.page <= pages && (
          <nav className="pagination" aria-label="Paginación de visitas">
            {query.page > 1 && <Link className="button outline" href={href(query.page - 1)}><ArrowLeft size={16} aria-hidden="true" /> Anterior</Link>}
            <span aria-current="page">Página {query.page} de {pages}</span>
            {query.page < pages && <Link className="button outline" href={href(query.page + 1)}>Siguiente <ArrowRight size={16} aria-hidden="true" /></Link>}
          </nav>
        )}
      </section>
    </section>
  );
}
