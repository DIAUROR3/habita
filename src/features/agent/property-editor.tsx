"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { DashboardLink, useUnsavedNavigation } from "@/features/auth/unsaved-navigation";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { commercialPriceSchema, createPropertySchema, originalAmountSchema, updatePropertySchema } from "@/features/properties/property.schema";
import { commercialPriceMessage } from "@/features/properties/commercial-policy";
import { normalizePropertyText, propertyTextLimits, type PropertyTextField } from "@/features/properties/property-text";
import { operationLabels, operationPriceLabels, operations, PropertyCurrency, OperationType } from "@/features/properties/operation";
import { PropertyPhoto } from "@/features/public-portal/property-photo";
import { agentPath, editable, formatAmount, formatRate, requestData, type PrivateProperty, type Amenity, type Category, type ExchangeRate } from "@/features/properties/property-api";
import { RequestError, usePropertyNotice } from "@/features/properties/property-feedback";
import { extraFieldNames, PropertyExtraFields } from "./property-extra-fields";
import { usePropertyResource } from "@/features/properties/use-property-resource";

function loadCategories(signal: AbortSignal) {
  return requestData<Category[]>("/api/categories", { signal });
}

function loadAmenities(signal: AbortSignal) {
  return requestData<Amenity[]>("/api/amenities", { signal });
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

const fields = ["title", "description", "city", "zone", "categoryId", "imageUrl", "operationType", "originalCurrency", "originalAmount", ...extraFieldNames, "amenityIds"] as const;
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

function PropertyTextInput({ name, label, initial = "", error }: {
  name: PropertyTextField;
  label: string;
  initial?: string;
  error?: string;
}) {
  const [value, setValue] = useState(initial);
  const { min, max } = propertyTextLimits[name];
  const props = {
    id: name,
    name,
    required: true,
    minLength: min,
    maxLength: max,
    "aria-invalid": Boolean(error),
    "aria-describedby": `${name}-counter${error ? ` ${name}-error` : ""}`,
    value,
  };

  return (
    <Field name={name} label={label} error={error}>
      {name === "description" ? (
        <textarea {...props} rows={6} onChange={(event) => setValue(event.target.value)} />
      ) : (
        <input {...props} onChange={(event) => setValue(event.target.value)} />
      )}
      <p className="field-counter" id={`${name}-counter`}>
        {normalizePropertyText(value, name).length} / {max} caracteres · Mínimo {min}
      </p>
    </Field>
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
  const amenities = usePropertyResource(loadAmenities);
  const [categoryId, setCategoryId] = useState(property?.categoryId ?? "");
  const rate = usePropertyResource(loadRate);
  const [price, setPrice] = useState(property?.originalAmount ?? "");
  const [operation, setOperation] = useState<OperationType>(property?.operationType ?? "SALE");
  const [currency, setCurrency] = useState<PropertyCurrency>(property?.originalCurrency ?? "USD");
  const [image, setImage] = useState(property?.imageUrl ?? "");
  const [preview, setPreview] = useState(property?.imageUrl ?? null);
  const [previewError, setPreviewError] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [noChanges, setNoChanges] = useState(false);
  const [failure, setFailure] = useState<unknown>();
  const [saving, setSaving] = useState(false);
  const notify = usePropertyNotice();
  const router = useRouter();
  const { setDirty } = useUnsavedNavigation();

  useEffect(() => () => setDirty(false), [setDirty]);

  function changedFields(values: FormData) {
    return fields.filter((name) => {
      if (name === "amenityIds") {
        if (!amenities.data) return false;
        const previous = property?.amenities.map(({ amenity }) => amenity.id) ?? [];
        const selected = values.getAll(name);
        return previous.length !== selected.length || previous.some((id) => !selected.includes(id));
      }
      const initial = property?.[name]?.toString() ?? (name === "operationType" ? "SALE" : name === "originalCurrency" ? "USD" : "");
      return (values.get(name) ?? initial) !== initial;
    });
  }

  function trackChanges(event: FormEvent<HTMLFormElement>) {
    setNoChanges(false);
    setDirty(changedFields(new FormData(event.currentTarget)).length > 0);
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
    const submittedFields = new Set<FieldName>(property ? changedFields(formData) : fields);
    if (submittedFields.has("originalAmount") || submittedFields.has("originalCurrency")) {
      submittedFields.add("originalAmount");
      submittedFields.add("originalCurrency");
    }
    if (submittedFields.has("latitude") || submittedFields.has("longitude")) {
      submittedFields.add("latitude");
      submittedFields.add("longitude");
    }
    if (!amenities.data) submittedFields.delete("amenityIds");
    if (!submittedFields.size) {
      setNoChanges(true);
      return;
    }

    const values = Object.fromEntries([...submittedFields].map((name) => [name, name === "amenityIds" ? formData.getAll(name) : formData.get(name)]));
    for (const name of extraFieldNames) {
      if (typeof values[name] === "string" && !values[name].trim()) values[name] = null;
    }
    if ("imageUrl" in values) values.imageUrl = String(values.imageUrl ?? "").trim() || null;
    const schema = property ? updatePropertySchema : createPropertySchema;
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      const { fieldErrors } = parsed.error.flatten();
      setErrors(fieldErrors);
      const first = fields.find((name) => fieldErrors[name]);
      if (first) form.querySelector<HTMLElement>(`#${first}`)?.focus();
      return;
    }

    if (parsed.data.originalCurrency === "USD") {
      const usd = commercialPriceSchema(operation).safeParse(parsed.data.originalAmount);
      if (!usd.success) {
        setErrors({ originalAmount: [usd.error.issues[0].message] });
        form.querySelector<HTMLElement>("#originalAmount")?.focus();
        return;
      }
    }

    if (parsed.data.imageUrl && !safePreview(parsed.data.imageUrl)) {
      setErrors({ imageUrl: ["Ingresa una URL HTTPS válida y sin credenciales."] });
      form.querySelector<HTMLElement>("#imageUrl")?.focus();
      return;
    }

    setErrors({});
    setSaving(true);

    try {
      const result = await requestData<PrivateProperty>(property ? `/api/properties/${property.id}` : "/api/properties", {
        method: property ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      setDirty(false);
      notify(property ? "Cambios guardados." : "Borrador creado.");
      router.replace(`${agentPath}/${result.id}`);
    } catch (error) {
      setFailure(error);
      setSaving(false);
    }
  }

  const validPrice = originalAmountSchema.safeParse(price);
  const historical = Boolean(property && currency === property.originalCurrency &&
    validPrice.success && Number(validPrice.data) === Number(property.originalAmount));
  const appliedRate = historical ? property?.exchangeRate : rate.data?.rate;
  const estimate = appliedRate && validPrice.success
    ? (currency === "USD" ? Number(validPrice.data) * Number(appliedRate) : Number(validPrice.data) / Number(appliedRate))
    : null;

  function changeCurrency(next: PropertyCurrency) {
    if (next === currency) return;
    if (price.trim()) {
      if (!rate.data || !validPrice.success) return;
      const currentRate = Number(rate.data.rate);
      const converted = currency === "USD" ? Number(validPrice.data) * currentRate : Number(validPrice.data) / currentRate;
      setPrice(converted.toFixed(2));
    }
    setCurrency(next);
  }

  return (
    <form className="agent-editor" method="post" onChange={trackChanges} onSubmit={save} noValidate aria-busy={saving}>
      <fieldset disabled={saving} className="agent-editor-fields">
        <div className="editor-side">
          <div className="agent-panel editor-main">
            <h2>Datos de la propiedad</h2>
            <PropertyTextInput name="title" label="Título" initial={property?.title} error={errors.title?.[0]} />
            <PropertyTextInput name="description" label="Descripción" initial={property?.description} error={errors.description?.[0]} />
            <div className="editor-location">
              <PropertyTextInput name="city" label="Ciudad" initial={property?.city} error={errors.city?.[0]} />
              <PropertyTextInput name="zone" label="Zona" initial={property?.zone} error={errors.zone?.[0]} />
            </div>
            <Field name="categoryId" label="Categoría" error={errors.categoryId?.[0]}>
              {categories.data ? (
                <select {...attrs("categoryId")} required value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                  <option value="">{categories.data.length ? "Selecciona una categoría" : "No hay categorías disponibles"}</option>
                  {categories.data.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              ) : categories.pending ? <p role="status">Cargando categorías…</p> : <RequestError error={categories.error} retry={categories.retry} />}
            </Field>
          </div>
          <PropertyExtraFields property={property}
            land={categories.data?.find((category) => category.id === categoryId)?.slug === "terreno"}
            errors={errors} amenities={amenities.data}
            fallback={amenities.pending ? <p role="status">Cargando servicios…</p> : <RequestError error={amenities.error} retry={amenities.retry} />} />
        </div>
        <div className="editor-side">
          <section className="agent-panel editor-main">
            <h2>Operación y precio</h2>
            <Field name="operationType" label="Operación" error={errors.operationType?.[0]}>
              <select {...attrs("operationType")} value={operation} onChange={(event) => setOperation(OperationType[event.target.value as OperationType])}>
                {operations.map((option) => <option key={option} value={option}>{operationLabels[option]}</option>)}
              </select>
            </Field>
            <Field name="originalCurrency" label="Moneda de origen" error={errors.originalCurrency?.[0]}>
              <select {...attrs("originalCurrency")} value={currency} onChange={(event) => changeCurrency(PropertyCurrency[event.target.value as PropertyCurrency])}
                aria-describedby="currency-note">
                <option value="USD" disabled={currency !== "USD" && Boolean(price.trim()) && (!validPrice.success || !rate.data)}>USD · Dólares</option>
                <option value="BOB" disabled={currency !== "BOB" && Boolean(price.trim()) && (!validPrice.success || !rate.data)}>BOB · Bolivianos</option>
              </select>
            </Field>
            <p id="currency-note" className="agent-note">Al alternar una moneda con un monto válido se usa la tasa vigente para conservar su valor aproximado.</p>
            <Field name="originalAmount" label={`${operationPriceLabels[operation]} en ${currency}`} error={errors.originalAmount?.[0]}>
              <input {...attrs("originalAmount")} required inputMode="decimal" maxLength={15}
                aria-describedby={errors.originalAmount ? "originalAmount-error price-range" : "price-range"}
                value={price} onChange={(event) => setPrice(event.target.value)} />
            </Field>
            <p id="price-range" className="agent-note">{commercialPriceMessage(operation)}</p>
            {!historical && rate.pending && <p role="status">Consultando el tipo de cambio…</p>}
            {appliedRate && (
              <dl className="agent-facts">
                <div>
                  <dt>{historical ? property?.exchangeRateIsIllustrative ? "Tasa ilustrativa del registro" : "Tipo de cambio histórico" : "Tipo de cambio vigente"}</dt>
                  <dd>1 USD = {formatRate.format(Number(appliedRate))} BOB</dd>
                </div>
                <div>
                  <dt>{historical ? "Equivalencia guardada" : "Equivalencia estimada"}</dt>
                  <dd>{estimate === null ? "Ingresa un monto válido" :
                    currency === "USD" ? `BOB ${formatAmount.format(historical ? Number(property?.priceBob) : estimate)}`
                      : `USD ${formatAmount.format(historical ? Number(property?.priceUsd) : estimate)}`}</dd>
                </div>
              </dl>
            )}
            {!rate.data && rate.error !== undefined && (
              <div className="agent-error">
                <p role="alert">El tipo de cambio vigente no está disponible. Crear un precio o cambiar su monto o moneda requiere una cotización vigente.</p>
                <button type="button" className="button outline" onClick={rate.retry}>Consultar de nuevo</button>
              </div>
            )}
            <p className="agent-note">El servidor calcula la equivalencia definitiva y conserva la tasa anterior cuando el monto y la moneda se mantienen.</p>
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
      {noChanges && <p role="status">No hay cambios que guardar.</p>}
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
