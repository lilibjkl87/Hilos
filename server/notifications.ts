import { prisma } from "./prisma";

export type SimEmail = {
  to: string;
  subject: string;
  body: string;
  type: string;
};

/** Simulated email: logs to console and audit trail (MVP escolar). */
export async function sendSimulatedEmail(
  email: SimEmail,
  opts?: { userId?: string; entityId?: string }
) {
  console.log(
    `[email-sim] To: ${email.to}\nSubject: ${email.subject}\n---\n${email.body}\n---`
  );

  await prisma.auditLog.create({
    data: {
      userId: opts?.userId ?? null,
      action: "EMAIL_SIMULATED",
      entity: email.type,
      entityId: opts?.entityId ?? null,
      metadata: {
        to: email.to,
        subject: email.subject,
        preview: email.body.slice(0, 200),
      },
    },
  });
}
