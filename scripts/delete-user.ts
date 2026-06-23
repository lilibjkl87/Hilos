import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const search = process.argv[2] ?? "";
if (!search.trim()) {
  console.error("Uso: npm run user:delete -- <nombre o email>");
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const users = await prisma.user.findMany({
    where: {
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ],
    },
    select: { id: true, name: true, email: true, role: true },
  });

  if (users.length === 0) {
    console.log(`No se encontró ningún usuario con "${search}".`);
    return;
  }

  const protectedEmails = new Set([
    "admin@hilo-connect.local",
    "proveedor@hilo-connect.local",
    "cliente@hilo-connect.local",
    "proveedor-pendiente@hilo-connect.local",
  ]);

  for (const u of users) {
    if (protectedEmails.has(u.email)) {
      console.log(`Omitido (cuenta demo): ${u.email}`);
      continue;
    }
    await prisma.user.delete({ where: { id: u.id } });
    console.log(`Eliminado: ${u.name} <${u.email}> (${u.role})`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
