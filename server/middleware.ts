import type { Request, Response, NextFunction } from "express";
import { Role } from "@prisma/client";
import { verifyToken } from "./auth";

export type AuthedRequest = Request & {
  user?: { id: string; role: Role; supplierId?: string };
};

export function authRequired(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return next(Object.assign(new Error("No autorizado"), { status: 401 }));
  }
  const token = header.slice("Bearer ".length);
  try {
    const payload = verifyToken(token);
    req.user = { id: payload.sub, role: payload.role, supplierId: payload.supplierId };
    return next();
  } catch {
    return next(Object.assign(new Error("Token inválido"), { status: 401 }));
  }
}

export function optionalAuth(
  req: AuthedRequest,
  _res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next();
  const token = header.slice("Bearer ".length);
  try {
    const payload = verifyToken(token);
    req.user = { id: payload.sub, role: payload.role, supplierId: payload.supplierId };
  } catch {
    /* guest checkout */
  }
  return next();
}

export function requireRole(...roles: Role[]) {
  return (req: AuthedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(Object.assign(new Error("No autorizado"), { status: 401 }));
    if (!roles.includes(req.user.role)) {
      return next(Object.assign(new Error("Prohibido"), { status: 403 }));
    }
    return next();
  };
}

