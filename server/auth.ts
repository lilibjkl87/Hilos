import "dotenv/config";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "./prisma";
import { AccountStatus, Role, SupplierStatus } from "@prisma/client";

const JWT_SECRET: string = process.env.JWT_SECRET ?? "";
if (!JWT_SECRET) throw new Error("JWT_SECRET is required in .env");

export const registerCustomerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().min(7).optional(),
  address: z.string().min(8, "La direccion es obligatoria"),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const registerSupplierSchema = z.object({
  commercialName: z.string().min(2),
  legalName: z.string().min(2),
  rfc: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^([A-Z&Ñ]{3,4})\d{6}([A-Z0-9]{3})$/,
      "RFC inválido (formato México)"
    ),
  fiscalAddress: z.string().min(10),
  phone: z.string().min(7),
  email: z.string().email(),
  password: z.string().min(8),
  paymentProofUrl: z.string().url().optional(), // simulated or Cloudinary URL
  acceptedTermsVersion: z.string().min(1),
});

export type JwtPayload = {
  sub: string;
  role: Role;
  supplierId?: string;
};

export function signToken(payload: JwtPayload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function registerCustomer(input: z.infer<typeof registerCustomerSchema>) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw Object.assign(new Error("Email ya registrado"), { status: 409 });

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      address: input.address,
      passwordHash: await hashPassword(input.password),
      role: Role.CUSTOMER,
      status: AccountStatus.ACTIVE,
    },
    select: { id: true, email: true, name: true, role: true },
  });

  return user;
}

export async function registerSupplier(input: z.infer<typeof registerSupplierSchema>) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw Object.assign(new Error("Email ya registrado"), { status: 409 });

  const terms = await prisma.termsDocument.findUnique({
    where: { version: input.acceptedTermsVersion },
  });
  if (!terms) throw Object.assign(new Error("Versión de términos inválida"), { status: 400 });

  const user = await prisma.user.create({
    data: {
      name: input.commercialName,
      email: input.email,
      phone: input.phone,
      passwordHash: await hashPassword(input.password),
      role: Role.PROVIDER,
      status: AccountStatus.PENDING,
      supplierProfile: {
        create: {
          commercialName: input.commercialName,
          legalName: input.legalName,
          rfc: input.rfc,
          fiscalAddress: input.fiscalAddress,
          paymentProofUrl: input.paymentProofUrl,
          status: SupplierStatus.PENDING,
          termsAcceptedAt: new Date(),
        },
      },
      termsAcceptances: {
        create: {
          termsId: terms.id,
        },
      },
    },
    include: { supplierProfile: true },
  });

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    supplierId: user.supplierProfile?.id,
    supplierStatus: user.supplierProfile?.status,
  };
}
