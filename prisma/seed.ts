
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { calculatePropertyAmounts } from "../src/server/properties/property-pricing";

import {
  PrismaClient,
  Prisma,
} from "../src/generated/prisma/client";

import {
  Role,
  PropertyStatus,
  type OperationType,
  type PropertyCurrency,
} from "../src/generated/prisma/enums";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not configured");
}

if (process.env.ALLOW_DEMO_SEED !== "true") {
  throw new Error(
    "Demo seed requires ALLOW_DEMO_SEED=true",
  );
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const DEMO_PASSWORD = "HabitaDemo2026!";

// Illustrative exchange rate for demo fixtures only.
const DEMO_RATE = new Prisma.Decimal("6.96");

const categories = [
  { name: "Casa", slug: "casa" },
  { name: "Departamento", slug: "departamento" },
  { name: "Terreno", slug: "terreno" },
  { name: "Oficina", slug: "oficina" },
  { name: "Local comercial", slug: "local-comercial" },
];

const users = [
  {
    name: "Agente Demo",
    email: "agente@habita.demo",
    role: Role.AGENT,
  },
  {
    name: "Agente Secundario",
    email: "agente2@habita.demo",
    role: Role.AGENT,
  },
  {
    name: "Supervisor Demo",
    email: "supervisor@habita.demo",
    role: Role.SUPERVISOR,
  },
];

const properties: {
  id: string; title: string; description: string; city: string; zone: string; category: string;
  originalAmount: string; originalCurrency?: PropertyCurrency; operationType?: OperationType;
  status: PropertyStatus; agent: string;
}[] = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    title: "Departamento moderno en Calacoto",
    description:
      "Departamento luminoso con amplios ambientes, excelente ubicación y acceso a servicios.",
    city: "La Paz",
    zone: "Calacoto",
    category: "departamento",
    originalAmount: "125000",
    status: PropertyStatus.APPROVED,
    agent: "agente@habita.demo",
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    title: "Casa familiar en Achumani",
    description:
      "Casa de dos plantas con jardín privado, garaje y espacios ideales para toda la familia.",
    city: "La Paz",
    zone: "Achumani",
    category: "casa",
    originalAmount: "245000",
    status: PropertyStatus.APPROVED,
    agent: "agente@habita.demo",
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    title: "Departamento ejecutivo en Equipetrol",
    description:
      "Departamento contemporáneo ubicado en una zona empresarial y residencial.",
    city: "Santa Cruz",
    zone: "Equipetrol",
    category: "departamento",
    originalAmount: "98000",
    status: PropertyStatus.APPROVED,
    agent: "agente2@habita.demo",
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    title: "Terreno residencial en Tiquipaya",
    description:
      "Terreno con potencial para construcción residencial en un entorno tranquilo.",
    city: "Cochabamba",
    zone: "Tiquipaya",
    category: "terreno",
    originalAmount: "65000",
    status: PropertyStatus.APPROVED,
    agent: "agente2@habita.demo",
  },
  {
    id: "10000000-0000-4000-8000-000000000005",
    title: "Oficina en Sopocachi",
    description:
      "Oficina con espacios de trabajo y excelente conectividad urbana.",
    city: "La Paz",
    zone: "Sopocachi",
    category: "oficina",
    originalAmount: "89000",
    status: PropertyStatus.IN_REVIEW,
    agent: "agente@habita.demo",
  },
  {
    id: "10000000-0000-4000-8000-000000000006",
    title: "Casa residencial en Mallasilla",
    description:
      "Casa residencial con áreas verdes y amplios espacios interiores.",
    city: "La Paz",
    zone: "Mallasilla",
    category: "casa",
    originalAmount: "185000",
    status: PropertyStatus.RETURNED,
    agent: "agente@habita.demo",
  },
  {
    id: "10000000-0000-4000-8000-000000000007",
    title: "Local comercial en Miraflores",
    description:
      "Local comercial ubicado en una zona de circulación frecuente.",
    city: "La Paz",
    zone: "Miraflores",
    category: "local-comercial",
    originalAmount: "75000",
    status: PropertyStatus.DRAFT,
    agent: "agente@habita.demo",
  },
  {
    id: "10000000-0000-4000-8000-000000000008",
    title: "Departamento en San Miguel",
    description:
      "Departamento con distribución funcional y cercanía a comercios.",
    city: "La Paz",
    zone: "San Miguel",
    category: "departamento",
    originalAmount: "110000",
    status: PropertyStatus.DRAFT,
    agent: "agente2@habita.demo",
  },
  {
    id: "10000000-0000-4000-8000-000000000009",
    title: "Departamento en alquiler en Cala Cala",
    description: "Departamento de dos dormitorios con lavandería y acceso a transporte. El alquiler se paga mensualmente.",
    city: "Cochabamba",
    zone: "Cala Cala",
    category: "departamento",
    operationType: "RENT",
    originalCurrency: "BOB",
    originalAmount: "3800",
    status: PropertyStatus.APPROVED,
    agent: "agente@habita.demo",
  },
  {
    id: "10000000-0000-4000-8000-000000000010",
    title: "Casa en anticrético en Irpavi",
    description: "Casa de tres dormitorios con patio y espacio de estacionamiento. El monto corresponde al anticrético completo.",
    city: "La Paz",
    zone: "Irpavi",
    category: "casa",
    operationType: "ANTICRETICO",
    originalCurrency: "USD",
    originalAmount: "30000",
    status: PropertyStatus.APPROVED,
    agent: "agente2@habita.demo",
  },
];

const demoFeatures: Record<string, {
  surfaceM2: string;
  bedrooms?: number;
  bathrooms?: number;
  parkingSpaces?: number;
  amenitySlugs: string[];
}> = {
  "departamento": { surfaceM2: "96.50", bedrooms: 2, bathrooms: 2, parkingSpaces: 1, amenitySlugs: ["agua-potable", "gas-domiciliario", "ascensor", "lavanderia"] },
  "casa": { surfaceM2: "210", bedrooms: 3, bathrooms: 2, parkingSpaces: 2, amenitySlugs: ["energia-electrica", "agua-potable", "areas-verdes", "permite-mascotas"] },
  "terreno": { surfaceM2: "480", amenitySlugs: ["energia-electrica", "agua-potable"] },
  "oficina": { surfaceM2: "73.20", bathrooms: 1, parkingSpaces: 1, amenitySlugs: ["internet", "seguridad", "ascensor"] },
  "local-comercial": { surfaceM2: "52", bathrooms: 1, amenitySlugs: ["energia-electrica", "agua-potable", "alcantarillado"] },
};

async function main() {
  console.log("Starting HABITA demo seed...");

  const passwordHash = await bcrypt.hash(
    DEMO_PASSWORD,
    12,
  );

  await prisma.$transaction(
    async (tx) => {
      for (const category of categories) {
        await tx.category.upsert({
          where: { slug: category.slug },
          update: {},
          create: category,
        });
      }

      console.log("Categories ready");

      for (const user of users) {
        await tx.user.upsert({
          where: { email: user.email },
          update: {},
          create: {
            ...user,
            passwordHash,
          },
        });
      }

      console.log("Demo users ready");

      const supervisor = await tx.user.findUniqueOrThrow({
        where: {
          email: "supervisor@habita.demo",
        },
      });

      const amenities = await tx.amenity.findMany({ select: { id: true, slug: true } });
      const amenityIds = new Map(amenities.map(({ id, slug }) => [slug, id]));

      for (const item of properties) {
        const existing = await tx.property.findUnique({
          where: { id: item.id },
        });

        if (existing) {
          continue;
        }

        const agent = await tx.user.findUniqueOrThrow({
          where: { email: item.agent },
        });

        const category =
          await tx.category.findUniqueOrThrow({
            where: { slug: item.category },
          });

        const originalCurrency = item.originalCurrency ?? "USD";
        const originalAmount = new Prisma.Decimal(item.originalAmount);
        const prices = calculatePropertyAmounts(originalAmount, originalCurrency, DEMO_RATE);

        const createdAt = new Date(
          Date.now() - 3 * 24 * 60 * 60 * 1000,
        );

        const submittedAt = new Date(
          Date.now() - 2 * 24 * 60 * 60 * 1000,
        );

        const reviewedAt = new Date(
          Date.now() - 24 * 60 * 60 * 1000,
        );

        const { amenitySlugs, ...features } = demoFeatures[item.category];
        const associations = amenitySlugs.map((slug) => {
          const amenityId = amenityIds.get(slug);
          if (!amenityId) throw new Error(`Falta el servicio de demostración: ${slug}`);
          return { amenityId };
        });

        const property = await tx.property.create({
          data: {
            id: item.id,
            ...features,
            amenities: { create: associations },
            title: item.title,
            description: item.description,
            city: item.city,
            zone: item.zone,
            operationType: item.operationType ?? "SALE",
            originalAmount,
            originalCurrency,
            ...prices,
            exchangeRateIsIllustrative: true,
            exchangeRate: DEMO_RATE,
            exchangeRateAt: createdAt,
            status: item.status,
            createdAt,
            publishedAt:
              item.status === PropertyStatus.APPROVED
                ? reviewedAt
                : null,
            agentId: agent.id,
            categoryId: category.id,
          },
        });

        await tx.reviewHistory.create({
          data: {
            propertyId: property.id,
            actorId: agent.id,
            previousStatus: null,
            newStatus: PropertyStatus.DRAFT,
            createdAt,
          },
        });

        if (item.status !== PropertyStatus.DRAFT) {
          await tx.reviewHistory.create({
            data: {
              propertyId: property.id,
              actorId: agent.id,
              previousStatus: PropertyStatus.DRAFT,
              newStatus: PropertyStatus.IN_REVIEW,
              createdAt: submittedAt,
            },
          });
        }

        if (
          item.status === PropertyStatus.APPROVED ||
          item.status === PropertyStatus.RETURNED
        ) {
          await tx.reviewHistory.create({
            data: {
              propertyId: property.id,
              actorId: supervisor.id,
              previousStatus: PropertyStatus.IN_REVIEW,
              newStatus: item.status,
              observations:
                item.status === PropertyStatus.RETURNED
                  ? "Completar la descripción y adjuntar una imagen representativa del inmueble."
                  : null,
              createdAt: reviewedAt,
            },
          });
        }
      }

      console.log("Demo properties and history ready");
    },
    {
      timeout: 30000,
    },
  );

  console.log("HABITA seed completed successfully");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
