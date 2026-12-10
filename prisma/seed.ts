
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

import {
  PrismaClient,
  Prisma,
} from "../src/generated/prisma/client";

import {
  Role,
  PropertyStatus,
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

const properties = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    title: "Departamento moderno en Calacoto",
    description:
      "Departamento luminoso con amplios ambientes, excelente ubicación y acceso a servicios.",
    city: "La Paz",
    zone: "Calacoto",
    category: "departamento",
    priceUsd: "125000",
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
    priceUsd: "245000",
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
    priceUsd: "98000",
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
    priceUsd: "65000",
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
    priceUsd: "89000",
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
    priceUsd: "185000",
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
    priceUsd: "75000",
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
    priceUsd: "110000",
    status: PropertyStatus.DRAFT,
    agent: "agente2@habita.demo",
  },
];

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

        const priceUsd = new Prisma.Decimal(
          item.priceUsd,
        );

        const priceBob = priceUsd
          .mul(DEMO_RATE)
          .toDecimalPlaces(2);

        const createdAt = new Date(
          Date.now() - 3 * 24 * 60 * 60 * 1000,
        );

        const submittedAt = new Date(
          Date.now() - 2 * 24 * 60 * 60 * 1000,
        );

        const reviewedAt = new Date(
          Date.now() - 24 * 60 * 60 * 1000,
        );

        const property = await tx.property.create({
          data: {
            id: item.id,
            title: item.title,
            description: item.description,
            city: item.city,
            zone: item.zone,
            priceUsd,
            priceBob,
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
