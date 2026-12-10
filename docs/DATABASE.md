# Base de datos

El [esquema Prisma](../prisma/schema.prisma) apunta a PostgreSQL. Los nombres del diagrama corresponden a los modelos. Los campos adicionales se describen en la tabla siguiente.

```mermaid
erDiagram
  User ||--o{ Property : posee
  User ||--o{ ReviewHistory : ejecuta
  Category ||--o{ Property : clasifica
  Property ||--o{ ReviewHistory : registra
  Property ||--o{ PropertyAmenity : declara
  Amenity ||--o{ PropertyAmenity : integra
  Property ||--o{ Appointment : recibe

  User {
    uuid id PK
    string name
    string email UK
    string passwordHash
    string commercialPhone
    Role role
  }
  Category {
    uuid id PK
    string name UK
    string slug UK
  }
  Property {
    uuid id PK
    uuid agentId FK
    uuid categoryId FK
    string title
    PropertyStatus status
    OperationType operationType
    PropertyCurrency originalCurrency
    decimal originalAmount
    decimal priceUsd
    decimal priceBob
    decimal exchangeRate
    datetime exchangeRateAt
    datetime publishedAt
    datetime deletedAt
  }
  ReviewHistory {
    uuid id PK
    uuid propertyId FK
    uuid actorId FK
    PropertyStatus previousStatus
    PropertyStatus newStatus
    string observations
    datetime createdAt
  }
  Amenity {
    uuid id PK
    string slug UK
    string name
  }
  PropertyAmenity {
    uuid propertyId PK, FK
    uuid amenityId PK, FK
  }
  Appointment {
    uuid id PK
    uuid propertyId FK
    string visitorName
    string visitorPhone
    string visitorEmail
    AppointmentModality modality
    AppointmentStatus status
    datetime scheduledAt
    datetime consentAt
  }
```

| Tabla | Campos y restricciones relevantes |
| --- | --- |
| `users` | Correo único, hash bcrypt, nombre, rol y fechas de creación y actualización. El contacto comercial opcional se restringe al agente y a un formato internacional. |
| `categories` | Nombre y slug únicos, fecha de creación. |
| `properties` | Descripción, imagen opcional, ciudad y zona. Superficie, habitaciones, baños, estacionamientos, dirección referencial, latitud y longitud opcionales. Incluye fechas de creación y actualización e indicador de tasa ilustrativa. |
| `review_history` | Inmueble y actor obligatorios. Valida las transiciones y exige una observación cuando el destino es `RETURNED`. |
| `amenities` | Catálogo con slug único. |
| `property_amenities` | Relación muchos a muchos con PK compuesta. El borrado físico de la propiedad limpiaría la relación por cascada. |
| `appointments` | Nombre, teléfono, correo, mensaje opcional, modalidad, estado y cuatro instantes `timestamptz(3)` para cita, consentimiento, creación y actualización. |

Las claves foráneas se declaran con `RESTRICT` salvo la relación a propiedad de `property_amenities`. La aplicación elimina borradores por marca `deletedAt`. SQL restringe dicha marca a borradores y exige fecha de publicación exclusivamente en el estado aprobado. Existen índices de propiedades por agente y estado, estado y fecha, estado y operación y fecha, categoría y ciudad y zona. El historial indexa propiedad y fecha, además del actor. La tabla puente indexa `amenityId`, la otra dirección está cubierta por la PK.

### Integridad monetaria y de citas

- Los importes tienen precisión `decimal(14,2)` y la tasa `decimal(12,6)`. Las restricciones exigen valores positivos y el importe de origen coincide con el precio de su moneda. Con origen USD, BOB equivale a la multiplicación redondeada. Con origen BOB, USD equivale a la división redondeada. El servidor contrasta las bandas comerciales y conserva la fuente temporal de la tasa aplicada.
- Las coordenadas se almacenan en pareja, con rangos de latitud y longitud. SQL también limita superficie, dormitorios, baños y estacionamientos.
- La cita debe ser posterior al consentimiento. Se indexan propiedad, estado y fecha, además de estado y fecha. Dos índices únicos parciales evitan repetir correo o teléfono de contacto para la misma propiedad y turno mientras la cita esté pendiente o confirmada.
- El bloqueo de fila del agente y la consulta transaccional de las citas confirmadas cubren solapamientos entre propiedades del mismo agente. La estrategia depende de que todas las escrituras de agenda pasen por el servicio, según [flujos](WORKFLOWS.md#visitas).

### Migraciones y datos de demostración

Las [cuatro migraciones SQL](../prisma/migrations) agregan esquema inicial, operaciones y moneda, características y contacto, y agenda. La migración de características instala el catálogo inicial de comodidades. La de moneda preserva el origen USD en propiedades preexistentes. El seed usa claves estables para categorías, usuarios y propiedades, agrega historial y servicios a nuevas fichas y deja intactas las existentes. La autorización explícita de seed es independiente de las migraciones.
