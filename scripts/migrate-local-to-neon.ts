import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const localUrl = process.env.DATABASE_URL;
const neonUrl = process.env.NEON_DATABASE_URL;

if (!localUrl || !neonUrl) {
  console.error(
    "Faltan variables: DATABASE_URL (base local de la laptop) y NEON_DATABASE_URL (base en la nube)."
  );
  process.exit(1);
}

const local = new PrismaClient({
  adapter: new PrismaPg({ connectionString: localUrl }),
});
const neon = new PrismaClient({
  adapter: new PrismaPg({ connectionString: neonUrl }),
});

// Orden seguro por las relaciones (foreign keys)
const CLEAR_ORDER = [
  "auditLog",
  "simSaleItem",
  "simSale",
  "termsAcceptance",
  "inventory",
  "productImage",
  "product",
  "category",
  "branch",
  "subscription",
  "supplierProfile",
  "session",
  "user",
  "termsDocument",
  "siteContent",
] as const;

const COPY_ORDER = [
  "termsDocument",
  "siteContent",
  "user",
  "session",
  "supplierProfile",
  "subscription",
  "branch",
  "category",
  "product",
  "productImage",
  "inventory",
  "termsAcceptance",
  "simSale",
  "simSaleItem",
  "auditLog",
] as const;

async function main() {
  await local.$queryRaw`SELECT 1`;
  await neon.$queryRaw`SELECT 1`;

  console.log("1) Vaciando base de Neon (nube) ...");
  for (const model of CLEAR_ORDER) {
    const res = await (neon as any)[model].deleteMany();
    console.log(`   neon.${model}: ${res.count} filas eliminadas`);
  }

  console.log("2) Copiando datos de la laptop hacia Neon ...");
  const totals: Record<string, number> = {};
  for (const model of COPY_ORDER) {
    const rows = await (local as any)[model].findMany();
    for (const row of rows) {
      await (neon as any)[model].create({ data: row });
    }
    totals[model] = rows.length;
    console.log(`   ${model}: ${rows.length} filas copiadas`);
  }

  console.log("3) Migración completada.");
  console.log("   Productos en Neon:", totals["product"]);
  console.log("   Usuarios en Neon:", totals["user"]);
  console.log("   Pedidos en Neon:", totals["simSale"]);
}

main()
  .catch((e) => {
    console.error("Migración falló:", e);
    process.exit(1);
  })
  .finally(async () => {
    await local.$disconnect();
    await neon.$disconnect();
  });
