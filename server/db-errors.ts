import { Prisma } from "@prisma/client";

const DB_HINT =
  "Base de datos apagada o reiniciando. En la carpeta del proyecto ejecuta npm run db:dev y dejala abierta. Luego ejecuta npm run dev en otra terminal.";

export function isDatabaseError(err: unknown): boolean {
  if (err instanceof Prisma.PrismaClientKnownRequestError) return true;
  if (err instanceof Prisma.PrismaClientInitializationError) return true;
  if (err instanceof Prisma.PrismaClientRustPanicError) return true;
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("Invalid `prisma.") ||
    msg.includes("Connection terminated") ||
    msg.includes("ECONNREFUSED") ||
    msg.includes("Can't reach database") ||
    msg.includes("connect ECONNREFUSED")
  );
}

export function friendlyDatabaseMessage(err: unknown): string {
  if (isDatabaseError(err)) return DB_HINT;
  return err instanceof Error ? err.message : "Error de base de datos";
}
