# API HTTP

Las respuestas JSON de éxito usan `success: true` y normalmente `data`. Los errores devuelven `success: false` y `error` con `code` y `message`. Los identificadores se validan como UUID. En mutaciones, `Origin` debe coincidir con el origen de `APP_URL`. Usa `Content-Type: application/json` cuando hay cuerpo. La sesión viaja en la cookie HttpOnly `habita_session`.

## Endpoints

| Método y ruta | Acceso | Entrada | Respuesta de éxito |
| --- | --- | --- | --- |
| `POST /api/auth/login` | Público | `email`, `password` | 200, cuenta y cookie. |
| `POST /api/auth/logout` | Origen válido | Sin cuerpo | 200, mensaje. Elimina la cookie. |
| `GET /api/auth/me` | Sesión | Sin parámetros | 200, `id`, `name`, `email`, `role`. |
| `GET /api/auth/session` | Sesión | Sin parámetros | 200, `expiresAt`, `absoluteExpiresAt` y `serverTime` en milisegundos. |
| `POST /api/auth/session` | Sesión | Sin cuerpo | 200, tiempos de sesión y cookie renovada. |
| `GET /api/categories` | Público | Sin parámetros | 200, categorías. También se usa para el healthcheck. |
| `GET /api/amenities` | Público | Sin parámetros | 200, catálogo de servicios. |
| `GET /api/exchange-rate` | Agente, supervisor | Sin parámetros | 200, `rate` como string de seis decimales, `currency`, `effectiveDate`, `validFrom`, `validUntil`, `source`, `fetchedAt`. |
| `GET /api/public/properties` | Público | Búsqueda, filtros y paginación | 200, `data.items` y `data.pagination`. |
| `GET /api/public/properties/{id}` | Público | ID de propiedad aprobada | 200, ficha, características, servicios y nombre y teléfono comercial del agente si está disponible. |
| `GET /api/properties` | Agente, supervisor | Búsqueda, filtros, estado y paginación | 200, lista privada según permisos. |
| `POST /api/properties` | Agente | Ficha y monto original | 201, borrador y cabecera `Location`. |
| `GET /api/properties/{id}` | Agente, supervisor | ID de propiedad | 200, ficha privada e historial. |
| `PATCH /api/properties/{id}` | Agente propietario | Al menos un campo editable | 200, ficha actualizada. Solo borradores o devueltas. |
| `DELETE /api/properties/{id}` | Agente propietario | Sin cuerpo | 200, `data` con `id` y `deleted: true`. Solo borradores. |
| `POST /api/properties/{id}/submit` | Agente propietario | Sin cuerpo | 200, ficha en revisión. |
| `POST /api/properties/{id}/review` | Supervisor | `action` igual a `APPROVE` o `RETURN`. En devolución, `observations` de 5 a 2000 caracteres. | 200, ficha revisada. |
| `PATCH /api/agent/profile` | Agente | `commercialPhone` internacional o `null` para retirar | 200, teléfono comercial actualizado. |
| `GET /api/public/properties/{id}/appointments/availability` | Público | `date=AAAA-MM-DD` en La Paz | 200, arreglo con `time` y `state`. |
| `POST /api/public/properties/{id}/appointments` | Público | Datos de solicitud y consentimiento | 202, solo `success: true`. |
| `PATCH /api/appointments/{id}` | Agente propietario | `action` igual a `confirm`, `reject`, `cancel` o `complete` | 200, solo `success: true`. |

La bandeja privada de visitas realiza sus lecturas en un Server Component. La API pública de citas se limita a disponibilidad y recepción de solicitudes.

### Consultas de propiedades

Los filtros son `search` (hasta 160 caracteres), `city`, `categoryId` y `operationType` (`SALE`, `RENT` o `ANTICRETICO`). `page` empieza en 1 y admite hasta 10.000. `limit` admite de 1 a 50 y por defecto vale 12. La API privada admite `status` con `DRAFT`, `IN_REVIEW`, `RETURNED` o `APPROVED` dentro del alcance del rol. La API busca en título, descripción y zona. La página pública del catálogo limita su buscador al título. `pagination` contiene `page`, `limit`, `total` y `totalPages`.

### Ejemplos

Para crear un inmueble, usa un `categoryId` obtenido de `GET /api/categories`. Los importes de entrada se envían como texto decimal.

```json
{
  "title": "Departamento con terraza cubierta",
  "description": "Departamento de demostración con terraza y acceso independiente.",
  "city": "La Paz",
  "zone": "Sopocachi",
  "categoryId": "00000000-0000-4000-8000-000000000001",
  "operationType": "RENT",
  "originalCurrency": "BOB",
  "originalAmount": "3500.00"
}
```

Los campos opcionales incluyen `imageUrl` HTTPS, datos de superficie y habitaciones, dirección referencial, el par de coordenadas y `amenityIds`. Existe compatibilidad con `priceUsd` como entrada única en USD. En la respuesta, `priceUsd`, `priceBob` y `exchangeRate` se serializan como strings. El servidor deriva estado, agente, fecha e importes calculados.

Cuerpo de una devolución:

```json
{"action":"RETURN","observations":"Aclara la ubicación referencial del inmueble."}
```

Ejemplo de solicitud pública. Sustituye la fecha por un día futuro dentro de 30 días.

```json
{
  "visitorName": "Visitante Ejemplo",
  "visitorPhone": "+12025550150",
  "visitorEmail": "visita@example.invalid",
  "date": "2026-12-16",
  "time": "10:00",
  "modality": "IN_PERSON",
  "consent": true
}
```

La modalidad también admite `VIRTUAL`. `message` es opcional y admite 500 caracteres. Una solicitud aceptada o deduplicada retorna este JSON:

```json
{"success":true}
```

Ejemplo de disponibilidad con un elemento de la lista:

```json
{"success":true,"data":[{"time":"10:00","state":"available"}]}
```

Los estados de horario son `available`, `occupied`, `past` y `outside`.

### Errores relevantes

| HTTP | Códigos habituales |
| --- | --- |
| 400 | `INVALID_JSON` para un cuerpo que no es JSON válido. |
| 401 | `INVALID_CREDENTIALS`, `UNAUTHENTICATED`, `SESSION_EXPIRED`. |
| 403 | `FORBIDDEN`, `UNTRUSTED_ORIGIN`. |
| 404 | `PROPERTY_NOT_FOUND`, `APPOINTMENT_NOT_FOUND`. Incluye recursos fuera del ámbito permitido. |
| 409 | `PROPERTY_CONFLICT`, `INVALID_PROPERTY_STATUS`, `APPOINTMENT_SLOT_CONFLICT`, `INVALID_APPOINTMENT_TRANSITION`. |
| 413 | `PAYLOAD_TOO_LARGE`. Login admite hasta 4 KiB, las solicitudes públicas de visita 8 KiB y su transición 1 KiB. El límite predeterminado de JSON es 64 KiB. |
| 415 | `UNSUPPORTED_MEDIA_TYPE`. |
| 422 | `VALIDATION_ERROR`, `INVALID_AMENITIES`, `COMMERCIAL_PRICE_OUT_OF_RANGE`, `INVALID_APPOINTMENT_TIME`, `INVALID_APPOINTMENT_DATE`. |
| 429 | `TOO_MANY_ATTEMPTS`, `TOO_MANY_REQUESTS`, `APPOINTMENT_RATE_LIMIT`. |
| 500 | `INTERNAL_ERROR` con mensaje genérico. |
| 502–503 | `INVALID_EXCHANGE_RATE`, `EXCHANGE_RATE_UNAVAILABLE`, `EXCHANGE_RATE_EXPIRED`. |

```json
{"success":false,"error":{"code":"APPOINTMENT_SLOT_CONFLICT","message":"Ese horario ya está ocupado. Elige otro turno."}}
```
