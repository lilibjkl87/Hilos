import { prisma } from "../server/prisma";

async function main() {
  await prisma.$queryRaw`SELECT 1`;
  const count = await prisma.user.count();
  console.log("DB OK — usuarios:", count);
}

main()
  .catch((e) => {
    console.error("DB FAIL:", e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
