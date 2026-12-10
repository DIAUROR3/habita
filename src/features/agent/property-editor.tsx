"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { DashboardLink, useUnsavedNavigation } from "@/features/auth/unsaved-navigation";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createPropertySchema, type CreatePropertyInput } from "@/features/properties/property.schema";
import { PropertyPhoto } from "@/features/public-portal/property-photo";
import { agentPath, editable, formatAmount, formatRate, requestData, type PrivateProperty, type Category, type ExchangeRate } from "@/features/properties/property-api";
import { RequestError, usePropertyNotice } from "@/features/properties/property-feedback";
import { usePropertyResource } from "@/features/properties/use-property-resource";

function loadCategories(signal: AbortSignal) {
  return requestData<Category[]>("/api/categories", { signal });
}

function loadRate(signal: AbortSignal) {
  return requestData<ExchangeRate>("/api/exchange-rate", { signal });
}

export function AgentPropertyEditor({ id }: { id?: string }) {
  return (
    <section className="dashboard-home agent-page">
      <DashboardLink className="text-link agent-back" href={id ? `${agentPath}/${id}` : agentPath}>
        <ArrowLeft size={17} aria-hidden="true" /> {id ? "Volver al detalle" : "Mis propiedades"}
      </DashboardLink>
      <h1>{id ? "Editar propiedad" : "Nueva propiedad"}</h1>
      {id ? <EditProperty id={id} /> : <PropertyForm />}
    </section>
  );
}

function EditProperty({ id }: { id: string }) {
  const load = useCallback((signal: AbortSignal) => requestData<PrivateProperty>(`/api/properties/${id}`, { signal }), [id]);
  const { data, error, pending, retry } = usePropertyResource(load);
  if (pending) return <p role="status">Cargando propiedad…</p>;
  if (!data) return <RequestError error={error} retry={retry} />;
  if (!editable(data.status)) return <p className="agent-error" role="alert">Esta propiedad es de solo consulta en su estado actual.</p>;
  const observations = data.status === "RETURNED"
    ? data.reviews.find((review) => review.newStatus === "RETURNED" && review.observations)?.observations
    : null;

  return (
    <>
      {observations && (
        <section className="agent-observations">
          <h2>Observaciones del supervisor</h2>
          <p>{observations}</p>
        </section>
      )}
      <PropertyForm property={data} />
    </>
  );
}

const fields = ["title", "description", "city", "zone", "categoryId", "imageUrl", "priceUsd"] as const;
type FieldName = typeof fields[number];
type FieldErrors = Partial<Record<FieldName, string[]>>;

function Field({ name, label, error, children }: { name: FieldName; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {children}
      {error && <p className="form-error" id={`${name}-error`}>{error}</p>}
    </div>
  );
}

function safePreview(source: string) {
  try {
    const url = new URL(source);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch {
    // La vista previa solo se activa para direcciones HTTPS válidas.
  }
  return null;
}

function PropertyForm({ property }: { property?: PrivateProperty }) {
  const categories = usePropertyResource(loadCategories);
  const rate = usePropertyResource(loadRate);
  const [price, setPrice] = useState(property?.priceUsd ?? "");
  const [image, setImage] = useState(property?.imageUrl ?? "");
  const [preview, setPreview] = useState(property?.imageUrl ?? null);
  const [previewError, setPreviewError] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<unknown>();
  const [saving, setSaving] = useState(false);
  const notify = usePropertyNotice();
  const router = useRouter();
  const { setDirty } = useUnsavedNavigation();

  useEffect(() => () => setDirty(false), [setDirty]);

  function trackChanges(event: FormEvent<HTMLFormElement>) {
    const values = new FormData(event.currentTarget);
    setDirty(fields.some((name) => {
      const initial = property?.[name] ?? "";
      return (values.get(name) ?? initial) !== initial;
    }));
  }

  function attrs(name: FieldName) {
    return {
      id: name,
      name,
      "aria-invalid": Boolean(errors[name]),
      "aria-describedby": errors[name] ? `${name}-error` : undefined,
    };
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !categories.data?.length) return;
    setFailure(undefined);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const values = Object.fromEntries(fields.map((name) => [name, formData.get(name)]));
    values.imageUrl = String(values.imageUrl ?? "").trim() || null;
    const parsed = createPropertySchema.safeParse(values);
    if (!parsed.success) {
      const { fieldErrors } = parsed.error.flatten();
      setErrors({
        ...fieldErrors,
        city: fieldErrors.city && ["Ingresa una ciudad de entre 2 y 100 caracteres."],
        zone: fieldErrors.zone && ["Ingresa una zona de entre 2 y 100 caracteres."],
      });
      const first = fields.find((name) => fieldErrors[name]);
      if (first) form.querySelector<HTMLElement>(`#${first}`)?.focus();
      return;
    }

    if (parsed.data.imageUrl && !safePreview(parsed.data.imageUrl)) {
      setErrors({ imageUrl: ["Ingresa una URL HTTPS válida y sin credenciales."] });
      form.querySelector<HTMLElement>("#imageUrl")?.focus();
      return;
    }

    setErrors({});
    setSaving(true);
    const body: CreatePropertyInput = parsed.data;

    try {
      const result = await requestData<PrivateProperty>(property ? `/api/properties/${property.id}` : "/api/properties", {
        method: property ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setDirty(false);
      notify(property ? "Cambios guardados." : "Borrador creado.");
      router.replace(`${agentPath}/${result.id}`);
    } catch (error) {
      setFailure(error);
      setSaving(false);
    }
  }

  const validPrice = createPropertySchema.shape.priceUsd.safeParse(price);
  const estimate = rate.data && validPrice.success ? Number(validPrice.data) * Number(rate.data.rate) : null;

  return (
    <form className="agent-editor" method="post" onChange={trackChanges} onSubmit={save} noValidate aria-busy={saving}>
      <fieldset disabled={saving} className="agent-editor-fields">
        <div className="agent-panel editor-main">
          <h2>Datos de la propiedad</h2>
          <Field name="title" label="Título" error={errors.title?.[0]}>
            <input {...attrs("title")} required maxLength={160} defaultValue={property?.title} />
          </Field>
          <Field name="description" label="Descripción" error={errors.description?.[0]}>
            <textarea {...attrs("description")} required rows={6} maxLength={10000} defaultValue={property?.description} />
          </Field>
          <div className="editor-location">
            <Field name="city" label="Ciudad" error={errors.city?.[0]}>
              <input {...attrs("city")} required maxLength={100} defaultValue={property?.city} />
            </Field>
            <Field name="zone" label="Zona" error={errors.zone?.[0]}>
              <input {...attrs("zone")} required maxLength={100} defaultValue={property?.zone} />
            </Field>
          </div>
          <Field name="categoryId" label="Categoría" error={errors.categoryId?.[0]}>
            {categories.data ? (
              <select {...attrs("categoryId")} required defaultValue={property?.categoryId ?? ""}>
                <option value="">{categories.data.length ? "Selecciona una categoría" : "No hay categorías disponibles"}</option>
                {categories.data.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            ) : categories.pending ? <p role="status">Cargando categorías…</p> : <RequestError error={categories.error} retry={categories.retry} />}
          </Field>
        </div>
        <div className="editor-side">
          <section className="agent-panel editor-main">
            <h2>Precio y conversión</h2>
            <Field name="priceUsd" label="Precio en USD" error={errors.priceUsd?.[0]}>
              <input {...attrs("priceUsd")} required inputMode="decimal" maxLength={15} value={price} onChange={(event) => setPrice(event.target.value)} />
            </Field>
            {rate.pending && <p role="status">Consultando el tipo de cambio…</p>}
            {rate.data ? (
              <dl className="agent-facts">
                <div><dt>Tipo de cambio vigente</dt><dd>1 USD = {formatRate.format(Number(rate.data.rate))} BOB</dd></div>
                <div><dt>Precio estimado en BOB</dt><dd>{estimate === null ? "Ingresa un precio válido en USD" : `BOB ${formatAmount.format(estimate)}`}</dd></div>
              </dl>
            ) : rate.error !== undefined && (
              <div className="agent-error">
                <p role="alert">El tipo de cambio no está disponible. La creación o el cambio de precio requieren una cotización vigente.</p>
                <button type="button" className="button outline" onClick={rate.retry}>Consultar de nuevo</button>
              </div>
            )}
            <p className="agent-note">La conversión es referencial. El servidor calcula el precio definitivo al crear la propiedad o cambiar el precio en USD.</p>
          </section>
          <section className="agent-panel editor-main">
            <h2>Imagen</h2>
            <Field name="imageUrl" label="URL HTTPS (opcional)" error={errors.imageUrl?.[0]}>
              <input {...attrs("imageUrl")} type="url" maxLength={2048} value={image} onChange={(event) => {
                setImage(event.target.value);
                setPreview(null);
                setPreviewError(false);
              }} />
            </Field>
            <button type="button" className="button outline" disabled={!image.trim()} onClick={() => {
              const url = safePreview(image.trim());
              setPreview(url);
              setPreviewError(!url);
            }}>Ver vista previa</button>
            {previewError && <p className="form-error" role="alert">Ingresa una URL HTTPS válida y sin credenciales.</p>}
            {preview && <PropertyPhoto source={preview} title="Vista previa de la propiedad" />}
          </section>
        </div>
      </fieldset>
      {failure !== undefined && <RequestError error={failure} />}
      <div className="agent-actions">
        <button className="button" type="submit" disabled={saving || !categories.data?.length}>
          {saving ? "Guardando…" : property ? "Guardar cambios" : "Guardar borrador"}
        </button>
        <DashboardLink className="text-link" href={property ? `${agentPath}/${property.id}` : agentPath}>Cancelar</DashboardLink>
      </div>
    </form>
  );
}
