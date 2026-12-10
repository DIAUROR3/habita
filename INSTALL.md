# Instalación y despliegue de HABITA

## Requisitos

- Git, Node.js **24.22.1** según `.node-version` y npm **11.19.1**.
- Docker Engine o Docker Desktop con Compose v2 para iniciar PostgreSQL **17**. La base local escucha en **127.0.0.1:5434**.
- Puerto **3001** disponible para Next.js. Para Railway, instala la [CLI oficial](https://docs.railway.com/cli).

## Desde un clon nuevo

```bash
git clone https://github.com/DIAUROR3/habita.git
cd habita
node --version
npm --version
npm ci
cp -n .env.example .env
```

Ejecuta lo siguiente únicamente en el clon que acabas de configurar. Sustituye los marcadores en `.env` por dos valores aleatorios e independientes y no los imprime. La contraseña local y el valor de `DATABASE_URL` quedan sincronizados.

```bash
node --input-type=module <<'JS'
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const path = ".env";
const content = readFileSync(path, "utf8");
if (!content.includes("replace_with_secure_password") || !content.includes("replace_with_secure_random_secret")) {
  throw new Error("El archivo ya está configurado o no corresponde a la plantilla.");
}
const password = randomBytes(24).toString("hex");
const jwt = randomBytes(32).toString("hex");
writeFileSync(path, content.replaceAll("replace_with_secure_password", password)
  .replace("replace_with_secure_random_secret", jwt), { mode: 0o600 });
JS
chmod 600 .env
docker compose up -d postgres
docker compose ps postgres
npm run db:generate
npm run db:validate
npm run db:deploy
```

Espera a que Docker indique que PostgreSQL está saludable. `db:deploy` aplica las migraciones versionadas. `db:migrate` está destinado a desarrollar migraciones nuevas. El cliente Prisma se genera en `src/generated/prisma` y queda fuera de Git.

### Variables

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Conexión a PostgreSQL. En local apunta a `127.0.0.1:5434`. En Railway referencia la base privada existente. |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Inicialización del contenedor local con Compose. |
| `JWT_SECRET` | Secreto aleatorio del servidor de al menos 32 caracteres. Mantén su valor al actualizar el mismo entorno. |
| `APP_URL` | Origen exacto de navegación. Usa `http://localhost:3001` en local y la URL pública HTTPS del servicio en Railway. |
| `EXCHANGE_RATE_API_URL` | URL del proveedor de tipo de cambio, consultada exclusivamente por el servidor. La plantilla incluye el proveedor esperado. |
| `ALLOW_DEMO_SEED` | Autorización puntual para ejecutar el seed, con valor `true`. |
| `PORT` | Puerto de `npm start`. Railway lo asigna al servicio y en local se fija a 3001. |

### Datos y arranque

```bash
ALLOW_DEMO_SEED=true npm run db:seed
npm run dev
```

En [localhost:3001/login](http://localhost:3001/login) puedes usar `agente@habita.demo`, `agente2@habita.demo` o `supervisor@habita.demo`. La contraseña común de estas cuentas de evaluación es `HabitaDemo2026!`. El seed preserva las filas de demostración ya existentes y tiene como requisito las migraciones que instalan el catálogo de comodidades.

Para ensayar producción, detén el servidor de desarrollo antes de usar el mismo directorio de compilación.

```bash
npm run build
PORT=3001 npm start
```

El build genera Prisma con `prebuild` y usa Webpack. La compilación funciona sin conectarse a PostgreSQL y deja migraciones y seed para pasos separados. Una comprobación de compilación en una copia sin `.env` puede hacerse con `DATABASE_URL=postgresql://127.0.0.1:1/habita npm run build`. El arranque funcional sí requiere las variables de la tabla y la base migrada.

### Verificaciones

```bash
npm run typecheck
npm run lint
npm run db:validate
NODE_OPTIONS="--conditions=react-server" node --import tsx --test --test-isolation=none tests/*.test.ts
npm audit
git diff --check
```

### Problemas frecuentes

| Síntoma | Comprobación |
| --- | --- |
| Prisma no conecta | Revisa `docker compose ps postgres`, el puerto 5434 y la correspondencia entre `DATABASE_URL` y las credenciales originales del volumen. Cambiar las variables de Compose no modifica un rol ya creado. |
| TypeScript no encuentra Prisma | Ejecuta `npm run db:generate`. |
| El login responde 403 | Abre el mismo host, protocolo y puerto configurados en `APP_URL`. En local, usa `localhost` de forma consistente. |
| El tipo de cambio no está disponible | Comprueba la URL, conectividad, formato y vigencia del proveedor. La aplicación conserva los valores históricos de propiedades existentes. |
| El seed no arranca | Aplica las migraciones y usa `ALLOW_DEMO_SEED=true` durante ese comando. |
| El puerto está ocupado o el build interfiere con desarrollo | Detén el proceso anterior. Si cambias de puerto para probar, ajusta también `APP_URL`. |

## Actualización de la instalación existente en Railway

1. Identifica el proyecto, entorno, servicio y PostgreSQL existentes. Programa una copia de seguridad verificable y conserva el último despliegue válido. Utiliza una base separada para un ensayo de migración cuando sea posible.
2. Confirma en el servicio las variables `DATABASE_URL`, `JWT_SECRET`, `APP_URL` y `EXCHANGE_RATE_API_URL`. Mantén la conexión a la base actual y guarda los valores en Railway. Excluye `ALLOW_DEMO_SEED` de la configuración permanente.
3. En el panel o mediante el [archivo IaC del repositorio](.railway/railway.ts), confirma Dockerfile, comando previo al despliegue `npm run db:deploy`, arranque `npm start` y healthcheck `/api/categories` con 60 segundos de espera. El pre-deploy usa las variables del servicio y bloquea la salida si falla. El healthcheck comprueba que la aplicación puede servir una consulta a la base. [Pre-deploy de Railway](https://docs.railway.com/deployments/pre-deploy-command) · [Healthchecks de Railway](https://docs.railway.com/deployments/healthchecks)
4. Desde una copia revisada del repositorio, vincula el destino existente y verifica el contexto antes de subir la versión. Los siguientes comandos corresponden al despliegue definitivo, posterior a esta misión. [Comando link](https://docs.railway.com/cli/link) · [Comando up](https://docs.railway.com/cli/up)

```bash
railway login
railway link
railway status
railway up --service habita --environment production
```

Usa el nombre real del servicio y entorno si difieren. `railway up` sube el contenido de la copia de trabajo. Cuando la actualización termine, comprueba el resultado del pre-deploy, el healthcheck, HTTPS y navegación pública. Verifica el acceso de ambos roles, publicación exclusiva de aprobadas, respuesta vigente del tipo de cambio y la disponibilidad de visitas con datos ficticios. La versión de producción y la infraestructura real quedan pendientes de esa verificación.

Si el seed se creó en una versión anterior, una ejecución posterior no rellena campos de propiedades existentes. Inspecciona primero las filas de demostración por sus identificadores reservados. Solo si faltan datos para la evaluación, prepara y revisa una actualización dirigida a esas filas, con copia de seguridad y una autorización separada. Las ilustraciones se aplican en la vista a las fichas que también conservan el indicador de tasa ilustrativa. Los registros reales y temporales de QA quedan fuera de la actualización. Ante un fallo de migración, conserva el diagnóstico y evalúa la recuperación con la copia de seguridad. Un rollback de la aplicación no revierte el esquema de PostgreSQL.
