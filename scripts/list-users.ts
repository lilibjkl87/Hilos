import { PrismaClient, Role } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const DEMO_PASSWORDS: Record<string, string> = {
  "admin@hilo-connect.local": "Admin1234!",
  "proveedor@hilo-connect.local": "Proveedor1234!",
  "cliente@hilo-connect.local": "Cliente1234!",
  "proveedor-pendiente@hilo-connect.local": "Pendiente1234!",
};

async function main() {
  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }],
    include: {
      supplierProfile: {
        select: { commercialName: true, status: true, rfc: true },
      },
    },
  });

  const groups: Record<Role, typeof users> = {
    ADMIN: [],
    PROVIDER: [],
    CUSTOMER: [],
  };
  for (const u of users) groups[u.role].push(u);

  const labels: Record<Role, string> = {
    ADMIN: "Administradores",
    PROVIDER: "Proveedores",
    CUSTOMER: "Clientes",
  };

  for (const role of [Role.ADMIN, Role.PROVIDER, Role.CUSTOMER] as Role[]) {
    console.log(`\n=== ${labels[role]} (${groups[role].length}) ===\n`);
    if (groups[role].length === 0) {
      console.log("  (ninguno)\n");
      continue;
    }
    for (const u of groups[role]) {
      console.log(`  Nombre:   ${u.name}`);
      console.log(`  Email:    ${u.email}`);
      console.log(`  Estado:   ${u.status}`);
      if (u.phone) console.log(`  Teléfono: ${u.phone}`);
      if (u.supplierProfile) {
        console.log(`  Empresa:  ${u.supplierProfile.commercialName}`);
        console.log(`  RFC:      ${u.supplierProfile.rfc}`);
        console.log(`  Proveedor: ${u.supplierProfile.status}`);
      }
      const demoPwd = DEMO_PASSWORDS[u.email];
      if (demoPwd) console.log(`  Contraseña demo: ${demoPwd}`);
      console.log(`  Creado:   ${u.createdAt.toISOString().slice(0, 10)}`);
      console.log("");
    }
  }

  console.log(`Total usuarios: ${users.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
