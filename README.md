# HABITA

Portal inmobiliario boliviano que reúne un catálogo público y dos espacios privados para agentes y supervisores. El proyecto resuelve la prueba técnica Fullstack Junior de Ruizmier Group. Un agente registra un inmueble y un supervisor lo revisa antes de que aparezca en el catálogo. Los precios se presentan en dólares estadounidenses y bolivianos.

[Repositorio en GitHub](https://github.com/DIAUROR3/habita) · [Aplicación en Railway](https://habita-production-481ab0c0.up.railway.app) · [Instalación y despliegue](INSTALL.md)

La actualización final de producción se verificará después de esta misión. Las evidencias de entrega corresponden a pruebas locales y a una base desechable.

## Portal y paneles

- El catálogo permite buscar por título, filtrar por ciudad, categoría y operación y cambiar la moneda principal. La ficha reúne información del inmueble, contacto comercial autorizado y acceso a la solicitud de visita.
- El agente crea, consulta, corrige y envía propiedades a revisión. Puede eliminar sus borradores y consultar el historial y las observaciones.
- El supervisor consulta los envíos, aprueba o devuelve con observaciones y puede revisar las decisiones anteriores.
- Como ampliaciones, HABITA incluye venta, alquiler mensual y anticrético, importes de origen en USD o BOB, características y comodidades, ubicación referencial, un perfil comercial y una agenda de visitas.

[Cumplimiento de los requisitos de Ruizmier Group](docs/AUDIT.md#matriz-de-cumplimiento) · [Reglas y matriz de permisos](docs/WORKFLOWS.md#permisos)

### Capturas

Las capturas muestran el portal público con propiedades de demostración e imágenes ilustrativas. La captura de la ficha muestra el nombre ficticio del agente y carece de datos de contacto.

![Portada de HABITA en escritorio con buscador y propiedades destacadas](docs/capturas/portada.webp)

[Catálogo móvil a 390 px](docs/capturas/catalogo-movil.webp) · [Ficha en tableta a 820 px](docs/capturas/ficha-tableta.webp)

## Tecnología

| Tecnología | Versión | Uso |
| --- | --- | --- |
| Node.js y npm | 24.22.1 y 11.19.1 | Entorno fijado y dependencias reproducibles mediante el lockfile. |
| Next.js App Router y React | 16.5.1 y 19.3.1 | Renderizado en servidor y Route Handlers en una sola aplicación. React gestiona formularios y estados interactivos. |
| TypeScript y Zod | 5.9.3 y 4.6.7 | Tipos estrictos y esquemas de entrada compartidos entre interfaz y servidor. |
| PostgreSQL y Prisma | PostgreSQL 17 y Prisma 7.10.1 | Relaciones, transacciones, restricciones SQL y acceso tipado con el adaptador PostgreSQL. |
| Tailwind CSS y ESLint | 4.3.3 y 9.39.5 | Preflight de estilos junto con CSS propio y comprobación estática. |

Las versiones de dependencias corresponden a `package-lock.json`. PostgreSQL 17 corresponde a la imagen local `postgres:17-alpine`.

## Arquitectura y datos

`src/app` contiene páginas públicas, paneles y Route Handlers. `src/features` reúne formularios, esquemas y políticas compartidas. `src/server` contiene autorización, servicios y acceso a PostgreSQL. `prisma` define esquema, migraciones y seed. Los datos incluyen usuarios, categorías, propiedades, historial de revisión, comodidades, su relación con propiedades y visitas.

El flujo de revisión es **Borrador → En revisión → Aprobada**. Una devolución requiere observaciones y permite corregir y reenviar. El servidor asigna la fecha al aprobar y registra la transición con su responsable. El portal consulta publicaciones aprobadas, fechadas y vigentes en el catálogo.

El servidor consulta la URL configurada para el tipo de cambio, valida la respuesta y la vigencia en Bolivia. Usa `Decimal` para conservar moneda y monto originales, tipo de cambio histórico y equivalencias. Redondea los importes a dos decimales y almacena la tasa con seis. El tipo de cambio del seed está identificado como ilustrativo. Las bandas de precio son políticas comerciales configurables de HABITA.

[Arquitectura y secuencias](docs/ARCHITECTURE.md) · [Modelo y restricciones de datos](docs/DATABASE.md) · [Contrato HTTP](docs/API.md)

## Seguridad y visitas

El servidor verifica JWT firmados y cookies HttpOnly, Secure en producción y SameSite=Lax. El plazo de inactividad es de 15 minutos y el máximo absoluto es de 8 horas. Las mutaciones validan el origen y, cuando corresponde, la sesión, el rol y la pertenencia. Los esquemas estrictos restringen los campos editables. Las consultas públicas seleccionan campos explícitos y excluyen correos internos, hashes y datos de visitantes. La aplicación configura CSP, HSTS en producción y cabeceras contra incrustación y detección de tipos.

Las visitas se solicitan sin cuenta y con consentimiento. Se coordinan en hora de La Paz y se almacenan en UTC. Los índices parciales controlan duplicados y un bloqueo por agente serializa confirmaciones y solicitudes que compiten por un turno. La disponibilidad pública comunica únicamente horarios y estados. El agente confirma y contacta manualmente.

[Hallazgos, limitaciones y evidencias](docs/AUDIT.md)

## Inicio rápido y cuentas de demostración

Con Node.js, npm y Docker Compose listos, sigue [INSTALL.md](INSTALL.md) para configurar variables con valores propios. Después ejecuta:

```bash
npm ci
docker compose up -d postgres
npm run db:generate
npm run db:deploy
ALLOW_DEMO_SEED=true npm run db:seed
npm run dev
```

Abre [localhost:3001](http://localhost:3001). El seed crea estas cuentas públicas de evaluación:

| Rol | Correo | Contraseña de demostración |
| --- | --- | --- |
| Agente | `agente@habita.demo` | `HabitaDemo2026!` |
| Agente secundario | `agente2@habita.demo` | `HabitaDemo2026!` |
| Supervisor | `supervisor@habita.demo` | `HabitaDemo2026!` |

Usa las cuentas de demostración solo con datos ficticios. El seed exige autorización explícita mediante `ALLOW_DEMO_SEED=true`.

## Verificación

La [auditoría de entrega](docs/AUDIT.md#verificación-reproducible) registra los resultados y el alcance de los controles. Las pruebas unitarias cubren sesión, validación, conversión, características y citas. La comprobación SQL y HTTP se realiza sobre una base desechable. En la misión 7.5 se revisaron pantallas a 1440, 820 y 390 px con Playwright MCP, incluyendo navegación por teclado y el flujo de solicitud y confirmación de visitas.

## Uso de inteligencia artificial

- **ChatGPT** sirvió de apoyo para planificar las misiones, discutir arquitectura, revisar decisiones y resolver errores.
- **Codex CLI** inspeccionó el repositorio, implementó cambios, ejecutó verificaciones y preparó documentación. `AGENTS.md` y la skill [habita-frontend](.agents/skills/habita-frontend/SKILL.md) fijaron la identidad, la arquitectura y las restricciones del proyecto.
- En la misión de diseño se consultaron `design-taste-frontend`, `frontend-design`, `vercel-react-best-practices` y `web-design-guidelines`. Playwright MCP sirvió para revisar rutas, pantallas y flujos de usuario. Las skills de Prisma estaban disponibles en el entorno. Esta auditoría consultó el esquema, las migraciones, los servicios y la CLI directamente y no atribuye trabajo a skills cuya utilización efectiva no consta.
- El desarrollo fue incremental, por misiones. El desarrollador definió restricciones, revisó resultados y supervisó decisiones técnicas. Durante la recuperación de la misión 7.4 reportó sus propias verificaciones manuales de compilación, migración y agenda. Codex ejecutó comprobaciones unitarias, SQL y de navegador en sus sesiones de verificación.

Para reproducir el entorno de asistencia, abre el repositorio con Codex CLI, conserva `AGENTS.md` y la skill versionada en sus rutas y habilita Playwright MCP en la configuración local del agente si vas a probar la interfaz. Las skills externas pueden instalarse en el entorno del agente cuando se necesiten. La configuración del asistente, ChatGPT y Playwright MCP son opcionales para ejecutar HABITA.

Ejemplo de configuración opcional con la versión de Playwright MCP utilizada en la auditoría. Requiere un navegador compatible disponible en el entorno del agente. [Configuración MCP de Codex](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) · [Playwright MCP](https://github.com/microsoft/playwright-mcp)

```bash
codex mcp add playwright -- npx -y @playwright/mcp@0.0.86 --headless
codex mcp list
```

## Limitaciones y mejoras futuras

- Los límites de solicitudes viven en memoria por instancia. Un despliegue con varias réplicas necesita un control compartido.
- Cerrar sesión retira la cookie. La revocación inmediata de una copia del JWT requeriría un registro de sesiones o un mecanismo de revocación.
- La creación y los cambios que necesitan un precio nuevo dependen del proveedor de tipo de cambio. Las propiedades publicadas conservan sus importes históricos.
- Las fotos remotas dependen de su origen. Las visitas requieren coordinación manual y una política operativa de retención de datos antes de manejar datos personales reales.
- Una CSP con nonces y alertas operativas continuas son mejoras para una siguiente fase. La CSP actual admite scripts de arranque en línea.

## Créditos fotográficos

La portada y las fichas de demostración identifican sus fotos ilustrativas. Cada ficha usa una ilustración local únicamente si pertenece al conjunto de demostración, conserva la tasa marcada como ilustrativa y carece de URL. Se aplican recorte adaptable y optimización web.

| Uso | Fotografía y autoría | Licencia |
| --- | --- | --- |
| Portada | [Modern-home-dusk, vcmxnajg1](https://commons.wikimedia.org/wiki/File:Modern-home-dusk_(Creative_Commons).jpg) | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Casa | [Living room, Jarosław Ceborski](https://commons.wikimedia.org/wiki/File:Living_room_(Unsplash).jpg) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Departamento | [Apartment, Scott Webb](https://commons.wikimedia.org/wiki/File:Apartment-1851201_960_720.jpg) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Terreno | [Vacant lot, Eric Fischer](https://commons.wikimedia.org/wiki/File:Vacant_lot_(18609809275).jpg) | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Oficina | [Gray office building facade, Echo Grid](https://commons.wikimedia.org/wiki/File:Gray_office_building_facade_(Unsplash).jpg) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Local comercial | [Aetherius House, Hjamesberglen](https://commons.wikimedia.org/wiki/File:Aetherius_House,_shopfront.jpg) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

**Autor** · Caleb Josue Bustos Arispe
