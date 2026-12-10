# Arquitectura

```mermaid
flowchart LR
  B["Navegador"] -->|HTML y navegación| P["Next.js App Router"]
  B -->|HTTP JSON| H["Route Handlers"]
  P --> S["Servicios de dominio y autorización"]
  H --> S
  S --> O["Prisma Client y adaptador pg"]
  O --> DB[("PostgreSQL")]
  S -->|HTTPS desde servidor| FX["Proveedor de tipo de cambio"]
```

El portal y los paneles usan Server Components para página, protección de rutas y consultas cuando corresponda. Los formularios, preferencias y controles interactivos usan Client Components. Los servicios son la autoridad sobre permisos, estados, importes y escritura. La agenda privada se consulta desde el servidor de Next.js y modifica estados mediante un Route Handler.

## Autenticación

```mermaid
sequenceDiagram
  participant B as Navegador
  participant R as Route Handler
  participant S as Autenticación
  participant D as PostgreSQL
  B->>R: POST /api/auth/login
  R->>R: Validar origen, JSON y tasa de intentos
  R->>S: Correo y contraseña validados
  S->>D: Consultar cuenta por correo
  S->>S: Comparar contraseña con bcrypt
  S-->>R: Identidad pública para la sesión
  R-->>B: JWT en cookie HttpOnly y datos de cuenta
  B->>R: Petición privada con cookie
  R->>S: Verificar firma, vigencia y rol
  S->>D: Consultar usuario y comprobar pertenencia en el servicio
  R-->>B: Datos autorizados o error
```

El JWT contiene la identidad y los tiempos de sesión. La autorización consulta la cuenta del servidor. La renovación requiere una sesión válida y el origen permitido, y conserva el inicio absoluto. El usuario recibe un aviso un minuto antes de vencer y puede continuar. Las consultas de estado no extienden por sí solas el plazo.

## Creación y conversión

```mermaid
sequenceDiagram
  participant A as Agente
  participant H as Route Handler
  participant S as Servicio de propiedades
  participant X as Proveedor
  participant D as PostgreSQL
  A->>H: POST /api/properties
  H->>H: Autorizar AGENT y validar esquema
  H->>S: Monto original, moneda y ficha
  S->>X: Consultar tasa vigente
  X-->>S: Tasa y vigencia
  S->>S: Validar y convertir mediante Decimal
  S->>D: Transacción con borrador, comodidades e historial
  D-->>S: Propiedad persistida
  H-->>A: 201 y propiedad creada
```

La interfaz estima equivalencias. El servidor convierte sobre la tasa válida, aplica límites en equivalente USD y guarda la tasa y la fecha asociadas. Un cambio ajeno al importe preserva la tasa histórica. Se aceptan montos con dos decimales y se almacena una tasa con seis. Con origen USD se multiplica para BOB. Con origen BOB se divide para USD. Los resultados se redondean con `ROUND_HALF_UP`. La dependencia externa dispone de un timeout de cinco segundos y el servicio rechaza respuestas inválidas o fuera de vigencia en America/La_Paz.

## Organización

| Ruta | Responsabilidad |
| --- | --- |
| [src/app](../src/app) | Páginas del portal, login, paneles y Route Handlers de la API. |
| [src/features](../src/features) | Componentes, formularios, políticas y esquemas por dominio. |
| [src/server](../src/server) | Autenticación, origen, lectura HTTP acotada, servicios y Prisma. |
| [prisma](../prisma) | Esquema, migraciones SQL y seed controlado. |
| [tests](../tests) | Pruebas unitarias de dominio y HTTP. |
| [public](../public) | Marca e imágenes locales con sus licencias documentadas. |

El árbol público selecciona campos mediante proyecciones de Prisma. Las imágenes HTTPS aportadas se cargan en el navegador. Las imágenes locales ilustrativas se sirven con Next Image. [Contrato HTTP](API.md) · [Modelo de datos](DATABASE.md)
