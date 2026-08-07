import { Router } from "express";
import { z } from "zod";
import { prisma } from "./prisma";
import {
  loginSchema,
  registerCustomerSchema,
  registerSupplierSchema,
  signToken,
  verifyPassword,
} from "./auth";
import {
  authRequired,
  optionalAuth,
  requireRole,
  type AuthedRequest,
} from "./middleware";
import { sendSimulatedEmail } from "./notifications";
import { isImageUrl, storeProductImage } from "./upload";
import {
  defaultSiteContent,
  siteContentList,
  type SiteContentKey,
} from "../lib/site-content";
import {
  AccountStatus,
  DeliveryMethod,
  OrderStatus,
  PaymentMethod,
  Role,
  SupplierStatus,
  UnitOfSale,
} from "@prisma/client";

const imageUrlSchema = z
  .string()
  .refine(isImageUrl, "URL de imagen inválida")
  .optional();

const paymentMethodByInput: Record<string, PaymentMethod> = {
  tarjeta: PaymentMethod.CARD,
  spei: PaymentMethod.SPEI,
  oxxo: PaymentMethod.OXXO,
  contra_entrega: PaymentMethod.CASH_ON_DELIVERY,
};

const siteContentKeySchema = z.enum(["home", "nosotros", "blog", "contacto"]);
const siteContentInputSchema = z.object({
  title: z.string().min(1).max(120),
  subtitle: z.string().min(1).max(180),
  heading: z.string().min(1).max(160),
  body: z.string().min(1).max(1200),
  secondaryBody: z.string().max(1200).optional().nullable(),
  ctaLabel: z.string().max(120).optional().nullable(),
});

export const apiRouter = Router();

apiRouter.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, service: "hilo-connect-api", database: true });
  } catch {
    res.status(503).json({
      ok: false,
      service: "hilo-connect-api",
      database: false,
      error:
        "Base de datos no conectada. Ejecuta npm run db:dev en otra terminal y déjala abierta.",
    });
  }
});

// ---------- Auth ----------
apiRouter.post("/auth/register", async (req, res, next) => {
  try {
    const input = registerCustomerSchema.parse(req.body);
    const { registerCustomer } = await import("./auth");
    const user = await registerCustomer(input);
    const token = signToken({ sub: user.id, role: user.role });
    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        supplierId: null,
        supplierStatus: null,
      },
    });
  } catch (e) {
    next(e);
  }
});

apiRouter.post("/auth/register-supplier", async (req, res, next) => {
  try {
    const input = registerSupplierSchema.parse(req.body);
    const { registerSupplier } = await import("./auth");
    const supplierUser = await registerSupplier(input);
    // no token until approved (MVP)
    res.status(201).json({ ok: true, supplierUser });
  } catch (e) {
    next(e);
  }
});

apiRouter.post("/auth/login", async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: input.email },
      include: { supplierProfile: true },
    });
    if (!user) throw Object.assign(new Error("Credenciales inválidas"), { status: 401 });
    if (user.status === AccountStatus.DISABLED)
      throw Object.assign(new Error("Cuenta deshabilitada"), { status: 403 });
    if (user.role === Role.PROVIDER && user.status !== AccountStatus.ACTIVE)
      throw Object.assign(new Error("Proveedor pendiente de aprobación"), { status: 403 });

    if (
      user.role === Role.PROVIDER &&
      user.supplierProfile?.status !== SupplierStatus.APPROVED
    )
      throw Object.assign(new Error("Proveedor pendiente de aprobacion"), {
        status: 403,
      });

    const ok = await verifyPassword(input.password, user.passwordHash);
    if (!ok) throw Object.assign(new Error("Credenciales inválidas"), { status: 401 });

    const token = signToken({
      sub: user.id,
      role: user.role,
      supplierId: user.supplierProfile?.id ?? undefined,
    });
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        supplierId: user.supplierProfile?.id ?? null,
        supplierStatus: user.supplierProfile?.status ?? null,
      },
    });
  } catch (e) {
    next(e);
  }
});

// ---------- Customer ----------
apiRouter.get(
  "/customer/profile",
  authRequired,
  requireRole(Role.CUSTOMER),
  async (req: AuthedRequest, res, next) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          createdAt: true,
        },
      });
      if (!user)
        throw Object.assign(new Error("Usuario no encontrado"), { status: 404 });
      res.json(user);
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.put(
  "/customer/profile",
  authRequired,
  requireRole(Role.CUSTOMER),
  async (req: AuthedRequest, res, next) => {
    try {
      const input = z
        .object({
          name: z.string().min(2),
          phone: z.string().optional(),
          address: z.string().min(8),
        })
        .parse(req.body);

      const user = await prisma.user.update({
        where: { id: req.user!.id },
        data: {
          name: input.name,
          phone: input.phone?.trim() || null,
          address: input.address.trim(),
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          role: true,
          supplierProfile: { select: { id: true, status: true } },
        },
      });

      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
        supplierId: user.supplierProfile?.id ?? null,
        supplierStatus: user.supplierProfile?.status ?? null,
      });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.get(
  "/customer/orders",
  authRequired,
  requireRole(Role.CUSTOMER),
  async (req: AuthedRequest, res, next) => {
    try {
      const userId = req.user!.id;
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });
      if (!user) throw Object.assign(new Error("Usuario no encontrado"), { status: 404 });

      const sales = await prisma.simSale.findMany({
        where: {
          OR: [{ customerUserId: userId }, { customerEmail: user.email }],
        },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  images: {
                    select: { url: true },
                    orderBy: { sortOrder: "asc" },
                    take: 1,
                  },
                },
              },
            },
          },
          supplier: { select: { commercialName: true } },
          branch: { select: { id: true, name: true, city: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      });

      const byOrder = new Map<
        string,
        {
          orderRef: string;
          createdAt: string;
          totalCents: number;
          status: OrderStatus;
          paymentMethod: PaymentMethod;
          deliveryMethod: DeliveryMethod;
          shippingAddress: unknown;
          branch: { name: string; city: string } | null;
          shipments: {
            saleId: string;
            supplier: string;
            status: OrderStatus;
            trackingCode: string | null;
            statusNote: string | null;
            statusUpdatedAt: string | null;
          }[];
          lines: {
            supplier: string;
            productName: string;
            productSlug: string;
            imageUrl: string | null;
            quantity: number;
            lineTotalCents: number;
          }[];
        }
      >();

      for (const sale of sales) {
        const key = sale.orderRef;
        const existing = byOrder.get(key);
        const lines = sale.items.map((i) => ({
          supplier: sale.supplier.commercialName,
          productName: i.product.name,
          productSlug: i.product.slug,
          imageUrl: i.product.images[0]?.url ?? null,
          quantity: i.quantity,
          lineTotalCents: i.lineTotalCents,
        }));
        if (existing) {
          existing.totalCents += sale.totalCents;
          existing.lines.push(...lines);
          existing.shipments.push({
            saleId: sale.id,
            supplier: sale.supplier.commercialName,
            status: sale.status,
            trackingCode: sale.trackingCode,
            statusNote: sale.statusNote,
            statusUpdatedAt: sale.statusUpdatedAt?.toISOString() ?? null,
          });
          if (sale.status === OrderStatus.CANCELLED) existing.status = sale.status;
          else if (existing.status !== OrderStatus.CANCELLED) existing.status = sale.status;
        } else {
          byOrder.set(key, {
            orderRef: sale.orderRef,
            createdAt: sale.createdAt.toISOString(),
            totalCents: sale.totalCents,
            status: sale.status,
            paymentMethod: sale.paymentMethod,
            deliveryMethod: sale.deliveryMethod,
            shippingAddress: sale.shippingAddress,
            branch: sale.branch
              ? { name: sale.branch.name, city: sale.branch.city }
              : null,
            shipments: [
              {
                saleId: sale.id,
                supplier: sale.supplier.commercialName,
                status: sale.status,
                trackingCode: sale.trackingCode,
                statusNote: sale.statusNote,
                statusUpdatedAt: sale.statusUpdatedAt?.toISOString() ?? null,
              },
            ],
            lines,
          });
        }
      }

      const orders = [...byOrder.values()].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      res.json(orders);
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.put(
  "/customer/orders/:orderRef/fulfillment",
  authRequired,
  requireRole(Role.CUSTOMER),
  async (req: AuthedRequest, res, next) => {
    try {
      const orderRef = String(req.params.orderRef);
      const input = z
        .object({
          deliveryMethod: z.enum(["domicilio", "sucursal"]),
          branchId: z.string().optional(),
          shippingAddress: z
            .object({
              street: z.string().optional(),
              city: z.string().optional(),
              zip: z.string().optional(),
              phone: z.string().optional(),
            })
            .optional(),
        })
        .parse(req.body);

      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { email: true },
      });
      if (!user)
        throw Object.assign(new Error("Usuario no encontrado"), { status: 404 });

      const sales = await prisma.simSale.findMany({
        where: {
          orderRef,
          OR: [{ customerUserId: req.user!.id }, { customerEmail: user.email }],
        },
        select: { id: true },
      });
      if (sales.length === 0)
        throw Object.assign(new Error("Pedido no encontrado"), { status: 404 });

      let branchId: string | null = null;
      if (input.deliveryMethod === "sucursal") {
        if (!input.branchId)
          throw Object.assign(new Error("Selecciona una sucursal"), { status: 400 });
        const branch = await prisma.branch.findFirst({
          where: {
            id: input.branchId,
            active: true,
            supplier: { status: SupplierStatus.APPROVED },
          },
          select: { id: true },
        });
        if (!branch)
          throw Object.assign(new Error("Sucursal no valida"), { status: 400 });
        branchId = branch.id;
      }

      const deliveryMethod =
        input.deliveryMethod === "sucursal"
          ? DeliveryMethod.PICKUP
          : DeliveryMethod.HOME_DELIVERY;

      await prisma.simSale.updateMany({
        where: { id: { in: sales.map((s) => s.id) } },
        data: {
          branchId,
          deliveryMethod,
          shippingAddress:
            input.deliveryMethod === "domicilio"
              ? input.shippingAddress ?? undefined
              : input.shippingAddress?.phone
                ? { phone: input.shippingAddress.phone }
                : undefined,
          statusNote:
            input.deliveryMethod === "sucursal"
              ? "El cliente eligio recoger en tienda."
              : "El cliente eligio envio a domicilio.",
          statusUpdatedAt: new Date(),
        },
      });

      res.json({ ok: true, orderRef, deliveryMethod, branchId });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.post(
  "/customer/orders/:orderRef/cancel",
  authRequired,
  requireRole(Role.CUSTOMER),
  async (req: AuthedRequest, res, next) => {
    try {
      const orderRef = String(req.params.orderRef);
      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { email: true },
      });
      if (!user)
        throw Object.assign(new Error("Usuario no encontrado"), { status: 404 });

      const sales = await prisma.simSale.findMany({
        where: {
          orderRef,
          OR: [{ customerUserId: req.user!.id }, { customerEmail: user.email }],
        },
        include: { items: true },
      });
      if (sales.length === 0)
        throw Object.assign(new Error("Pedido no encontrado"), { status: 404 });

      const lockedStatuses: OrderStatus[] = [
        OrderStatus.SHIPPED,
        OrderStatus.READY_FOR_PICKUP,
        OrderStatus.DELIVERED,
      ];
      const locked = sales.some((sale) => lockedStatuses.includes(sale.status));
      if (locked) {
        throw Object.assign(
          new Error("Este pedido ya esta en entrega y no puede cancelarse desde la cuenta."),
          { status: 400 }
        );
      }

      if (sales.every((sale) => sale.status === OrderStatus.CANCELLED)) {
        res.json({ ok: true, orderRef, status: OrderStatus.CANCELLED });
        return;
      }

      await prisma.$transaction(async (tx) => {
        for (const sale of sales) {
          if (sale.status !== OrderStatus.CANCELLED) {
            for (const item of sale.items) {
              await tx.inventory.updateMany({
                where: { productId: item.productId },
                data: { stock: { increment: item.quantity } },
              });
            }
          }
        }
        await tx.simSale.updateMany({
          where: { id: { in: sales.map((sale) => sale.id) } },
          data: {
            status: OrderStatus.CANCELLED,
            statusNote: "Pedido cancelado por el cliente.",
            statusUpdatedAt: new Date(),
          },
        });
      });

      res.json({ ok: true, orderRef, status: OrderStatus.CANCELLED });
    } catch (e) {
      next(e);
    }
  }
);

// ---------- Public catalog (client) ----------
apiRouter.get("/catalog/categories", async (_req, res, next) => {
  try {
    const cats = await prisma.category.findMany({ orderBy: { name: "asc" } });
    res.json(cats);
  } catch (e) {
    next(e);
  }
});

apiRouter.get("/catalog/suppliers", async (_req, res, next) => {
  try {
    const suppliers = await prisma.supplierProfile.findMany({
      where: { status: SupplierStatus.APPROVED },
      select: { id: true, commercialName: true, status: true },
      orderBy: { commercialName: "asc" },
    });
    res.json(suppliers);
  } catch (e) {
    next(e);
  }
});

apiRouter.get("/catalog/branches", authRequired, async (req: AuthedRequest, res, next) => {
  try {
    const orderRef = req.query.orderRef ? String(req.query.orderRef) : "";
    if (!orderRef) {
      throw Object.assign(new Error("Pedido requerido"), { status: 403 });
    }
    const paidOrder = await prisma.simSale.findFirst({
      where: {
        orderRef,
        customerUserId: req.user!.id,
        status: OrderStatus.PAID,
      },
      select: { id: true },
    });
    if (!paidOrder) {
      throw Object.assign(new Error("Pedido no autorizado"), { status: 403 });
    }
    const branches = await prisma.branch.findMany({
      where: { active: true, supplier: { status: SupplierStatus.APPROVED } },
      include: { supplier: { select: { id: true, commercialName: true } } },
      orderBy: [{ state: "asc" }, { city: "asc" }],
    });
    res.json(branches);
  } catch (e) {
    next(e);
  }
});

apiRouter.get("/catalog/branches/:id", authRequired, async (req: AuthedRequest, res, next) => {
  try {
    const orderRef = req.query.orderRef ? String(req.query.orderRef) : "";
    if (!orderRef) {
      throw Object.assign(new Error("Pedido requerido"), { status: 403 });
    }
    const paidOrder = await prisma.simSale.findFirst({
      where: {
        orderRef,
        customerUserId: req.user!.id,
        status: OrderStatus.PAID,
      },
      select: { id: true },
    });
    if (!paidOrder) {
      throw Object.assign(new Error("Pedido no autorizado"), { status: 403 });
    }
    const id = String(req.params.id);
    const branch = await prisma.branch.findFirst({
      where: {
        id,
        active: true,
        supplier: { status: SupplierStatus.APPROVED },
      },
      include: { supplier: { select: { id: true, commercialName: true } } },
    });
    if (!branch)
      throw Object.assign(new Error("Sucursal no encontrada"), { status: 404 });
    res.json(branch);
  } catch (e) {
    next(e);
  }
});

apiRouter.post("/catalog/checkout", optionalAuth, async (req: AuthedRequest, res, next) => {
  try {
    const input = z
      .object({
        branchId: z.string().optional(),
        customerEmail: z.string().email().optional(),
        customerName: z.string().min(2).optional(),
        paymentMethod: z
          .enum(["tarjeta", "spei", "oxxo", "contra_entrega"])
          .optional(),
        deliveryMethod: z.enum(["domicilio", "sucursal"]).optional(),
        shippingAddress: z
          .object({
            street: z.string().optional(),
            city: z.string().optional(),
            zip: z.string().optional(),
            phone: z.string().optional(),
          })
          .optional(),
        paymentDetails: z
          .object({
            holder: z.string().optional(),
            last4: z.string().optional(),
          })
          .optional(),
        items: z
          .array(
            z.object({
              productId: z.string().min(1),
              quantity: z.number().int().positive(),
            })
          )
          .min(1),
      })
      .parse(req.body);

    const customerUserId =
      req.user?.role === Role.CUSTOMER ? req.user.id : undefined;
    const customerEmail =
      input.customerEmail ??
      (req.user?.role === Role.CUSTOMER
        ? (
            await prisma.user.findUnique({
              where: { id: req.user.id },
              select: { email: true },
            })
          )?.email
        : undefined);

    if (input.branchId) {
      const branch = await prisma.branch.findFirst({
        where: {
          id: input.branchId,
          active: true,
          supplier: { status: SupplierStatus.APPROVED },
        },
      });
      if (!branch)
        throw Object.assign(new Error("Sucursal no válida"), { status: 400 });
    }

    type Line = {
      productId: string;
      supplierId: string;
      quantity: number;
      unitPriceCents: number;
      inventoryId: string;
    };
    const lines: Line[] = [];

    for (const item of input.items) {
      const product = await prisma.product.findFirst({
        where: {
          id: item.productId,
          active: true,
          supplier: { status: SupplierStatus.APPROVED },
        },
        select: { id: true, supplierId: true, name: true },
      });
      if (!product)
        throw Object.assign(new Error(`Producto no disponible`), {
          status: 400,
        });

      let inv = null;
      if (input.branchId) {
        inv = await prisma.inventory.findFirst({
          where: {
            productId: product.id,
            branchId: input.branchId,
            active: true,
            stock: { gte: item.quantity },
          },
        });
      }
      if (!inv) {
        inv = await prisma.inventory.findFirst({
          where: {
            productId: product.id,
            active: true,
            stock: { gte: item.quantity },
          },
          orderBy: { priceCents: "asc" },
        });
      }
      if (!inv)
        throw Object.assign(
          new Error(`Sin stock suficiente: ${product.name}`),
          { status: 400 }
        );

      lines.push({
        productId: product.id,
        supplierId: product.supplierId,
        quantity: item.quantity,
        unitPriceCents: inv.priceCents,
        inventoryId: inv.id,
      });
    }

    const bySupplier = new Map<string, Line[]>();
    for (const line of lines) {
      const list = bySupplier.get(line.supplierId) ?? [];
      list.push(line);
      bySupplier.set(line.supplierId, list);
    }

    const orderRef = `HC-${Date.now().toString(36).toUpperCase()}`;
    const sales: { id: string; supplierId: string; totalCents: number }[] = [];
    const supplierConfigs = new Map(
      (
        await prisma.supplierProfile.findMany({
          where: { id: { in: [...bySupplier.keys()] } },
          select: { id: true, costOfSaleRate: true, commissionRate: true },
        })
      ).map((supplier) => [supplier.id, supplier])
    );
    const supplierEmails = new Map<string, { name: string; email: string }>();
    const paymentMethod =
      paymentMethodByInput[input.paymentMethod ?? "tarjeta"] ?? PaymentMethod.CARD;
    const deliveryMethod =
      (input.deliveryMethod ?? (input.branchId ? "sucursal" : "domicilio")) ===
      "sucursal"
        ? DeliveryMethod.PICKUP
        : DeliveryMethod.HOME_DELIVERY;
    const paymentSummary =
      paymentMethod === PaymentMethod.CARD
        ? {
            method: "Tarjeta",
            holder: input.paymentDetails?.holder ?? null,
            last4: input.paymentDetails?.last4 ?? null,
          }
        : {
            method:
              paymentMethod === PaymentMethod.SPEI
                ? "SPEI"
                : paymentMethod === PaymentMethod.OXXO
                  ? "OXXO"
                  : "Contra entrega",
          };

    for (const [supplierId, supplierLines] of bySupplier) {
      const totalCents = supplierLines.reduce(
        (sum, l) => sum + l.unitPriceCents * l.quantity,
        0
      );
      const supplierConfig = supplierConfigs.get(supplierId);
      const commissionRate = supplierConfig?.commissionRate ?? 0.1;
      const costOfSaleRate = supplierConfig?.costOfSaleRate ?? 0.8;
      const costOfSaleCents = Math.round(totalCents * costOfSaleRate);
      const utilityCents = Math.max(0, totalCents - costOfSaleCents);
      const commissionCents = Math.round(utilityCents * commissionRate);
      const supplierNetCents = totalCents - commissionCents;

      const sale = await prisma.simSale.create({
        data: {
          supplierId,
          branchId: input.branchId ?? null,
          orderRef,
          customerEmail: customerEmail ?? null,
          customerName: input.customerName ?? null,
          customerUserId: customerUserId ?? null,
          totalCents,
          commissionRate,
          commissionCents,
          supplierNetCents,
          status: OrderStatus.PAID,
          paymentMethod,
          deliveryMethod,
          shippingAddress: input.shippingAddress ?? undefined,
          paymentSummary,
          statusNote: "Pago registrado. El proveedor debe confirmar el pedido.",
          statusUpdatedAt: new Date(),
          items: {
            create: supplierLines.map((l) => ({
              productId: l.productId,
              quantity: l.quantity,
              unitPriceCents: l.unitPriceCents,
              lineTotalCents: l.unitPriceCents * l.quantity,
            })),
          },
        },
        include: {
          supplier: {
            select: {
              commercialName: true,
              user: { select: { email: true } },
            },
          },
        },
      });

      for (const line of supplierLines) {
        await prisma.inventory.update({
          where: { id: line.inventoryId },
          data: { stock: { decrement: line.quantity } },
        });
      }

      supplierEmails.set(supplierId, {
        name: sale.supplier.commercialName,
        email: sale.supplier.user.email,
      });

      sales.push({ id: sale.id, supplierId, totalCents });
    }

    const orderId = orderRef;
    const totalCents = sales.reduce((s, x) => s + x.totalCents, 0);

    if (customerEmail) {
      await sendSimulatedEmail(
        {
          to: customerEmail,
          subject: `Confirmación de pedido ${orderId}`,
          type: "ORDER_CONFIRMATION",
          body: `Hola${input.customerName ? ` ${input.customerName}` : ""},\n\nTu pedido ${orderId} fue registrado por un total de $${(totalCents / 100).toFixed(2)} MXN.\n\nGracias por comprar en hilo-connect.`,
        },
        { userId: customerUserId, entityId: orderId }
      );
    }

    for (const [, sup] of supplierEmails) {
      await sendSimulatedEmail(
        {
          to: sup.email,
          subject: `Nuevo pedido ${orderId} en hilo-connect`,
          type: "SUPPLIER_NEW_ORDER",
          body: `Hola ${sup.name},\n\nRecibiste un nuevo pedido (${orderId}) en la plataforma. Revisa tu panel de ventas.`,
        },
        { entityId: orderId }
      );
    }

    res.status(201).json({
      ok: true,
      orderId,
      orderRef,
      sales,
      totalCents,
      customerEmail: customerEmail ?? null,
      emailSent: !!customerEmail,
    });
  } catch (e) {
    next(e);
  }
});

apiRouter.get("/catalog/filters", async (_req, res, next) => {
  try {
    const products = await prisma.product.findMany({
      where: { active: true, supplier: { status: SupplierStatus.APPROVED } },
      select: { materialType: true, color: true, unit: true },
    });
    const materials = [
      ...new Set(
        products.map((p) => p.materialType?.trim()).filter((v): v is string => !!v)
      ),
    ].sort((a, b) => a.localeCompare(b, "es"));
    const colors = [
      ...new Set(
        products.map((p) => p.color?.trim()).filter((v): v is string => !!v)
      ),
    ].sort((a, b) => a.localeCompare(b, "es"));
    const units = [...new Set(products.map((p) => p.unit))];
    res.json({ materials, colors, units });
  } catch (e) {
    next(e);
  }
});

apiRouter.get("/catalog/products", async (req, res, next) => {
  try {
    const q = String(req.query.q ?? "").trim();
    const supplierId = req.query.supplierId ? String(req.query.supplierId) : undefined;
    const categorySlug = req.query.category ? String(req.query.category) : undefined;
    const materialType = req.query.material ? String(req.query.material) : undefined;
    const color = req.query.color ? String(req.query.color) : undefined;
    const unit = req.query.unit ? String(req.query.unit) : undefined;

    const products = await prisma.product.findMany({
      where: {
        active: true,
        supplier: { status: SupplierStatus.APPROVED },
        ...(supplierId ? { supplierId } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(materialType ? { materialType: { equals: materialType, mode: "insensitive" } } : {}),
        ...(color ? { color: { equals: color, mode: "insensitive" } } : {}),
        ...(unit ? { unit: unit as UnitOfSale } : {}),
        ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      },
      include: {
        supplier: { select: { id: true, commercialName: true } },
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" } },
        inventory: { where: { active: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 100,
    });

    res.json(products);
  } catch (e) {
    next(e);
  }
});

apiRouter.get("/catalog/products/:slug", async (req, res, next) => {
  try {
    const slug = String(req.params.slug);
    const product = await prisma.product.findFirst({
      where: {
        slug,
        active: true,
        supplier: { status: SupplierStatus.APPROVED },
      },
      include: {
        supplier: { select: { id: true, commercialName: true } },
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" } },
        inventory: {
          where: { active: true },
        },
      },
    });
    if (!product)
      throw Object.assign(new Error("Producto no encontrado"), { status: 404 });
    res.json(product);
  } catch (e) {
    next(e);
  }
});

// ---------- Editable site content ----------
apiRouter.get("/site-content", async (_req, res, next) => {
  try {
    const existing = await prisma.siteContent.findMany({
      orderBy: { label: "asc" },
    });
    const byKey = new Map(existing.map((row) => [row.key, row]));
    res.json(
      siteContentList.map((fallback) => byKey.get(fallback.key) ?? fallback)
    );
  } catch (e) {
    next(e);
  }
});

apiRouter.get("/site-content/:key", async (req, res, next) => {
  try {
    const key = siteContentKeySchema.parse(req.params.key) as SiteContentKey;
    const row = await prisma.siteContent.findUnique({ where: { key } });
    res.json(row ?? defaultSiteContent[key]);
  } catch (e) {
    next(e);
  }
});

// ---------- Admin ----------
apiRouter.get(
  "/admin/site-content",
  authRequired,
  requireRole(Role.ADMIN),
  async (_req, res, next) => {
    try {
      const existing = await prisma.siteContent.findMany({
        orderBy: { label: "asc" },
      });
      const byKey = new Map(existing.map((row) => [row.key, row]));
      res.json(
        siteContentList.map((fallback) => byKey.get(fallback.key) ?? fallback)
      );
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.put(
  "/admin/site-content/:key",
  authRequired,
  requireRole(Role.ADMIN),
  async (req, res, next) => {
    try {
      const key = siteContentKeySchema.parse(req.params.key) as SiteContentKey;
      const input = siteContentInputSchema.parse(req.body);
      const fallback = defaultSiteContent[key];
      const row = await prisma.siteContent.upsert({
        where: { key },
        update: {
          title: input.title,
          subtitle: input.subtitle,
          heading: input.heading,
          body: input.body,
          secondaryBody: input.secondaryBody?.trim() || null,
          ctaLabel: input.ctaLabel?.trim() || null,
        },
        create: {
          key,
          label: fallback.label,
          title: input.title,
          subtitle: input.subtitle,
          heading: input.heading,
          body: input.body,
          secondaryBody: input.secondaryBody?.trim() || null,
          ctaLabel: input.ctaLabel?.trim() || null,
        },
      });
      res.json(row);
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.get(
  "/admin/dashboard",
  authRequired,
  requireRole(Role.ADMIN),
  async (_req, res, next) => {
    try {
      const [
        supplierCounts,
        productCount,
        branchCount,
        salesAgg,
        recentSales,
        allSalesFinancials,
        supplierInventoryRows,
      ] = await Promise.all([
        prisma.supplierProfile.groupBy({
          by: ["status"],
          _count: { _all: true },
        }),
        prisma.product.count({
          where: { active: true, supplier: { status: SupplierStatus.APPROVED } },
        }),
        prisma.branch.count({
          where: { active: true, supplier: { status: SupplierStatus.APPROVED } },
        }),
        prisma.simSale.aggregate({
          _count: { _all: true },
          _sum: { totalCents: true, commissionCents: true, supplierNetCents: true },
        }),
        prisma.simSale.findMany({
          orderBy: { createdAt: "desc" },
          take: 120,
          include: {
            supplier: {
              select: {
                commercialName: true,
                costOfSaleRate: true,
                commissionRate: true,
              },
            },
          },
        }),
        prisma.simSale.findMany({
          select: {
            totalCents: true,
            supplier: {
              select: {
                costOfSaleRate: true,
                commissionRate: true,
              },
            },
          },
        }),
        prisma.supplierProfile.findMany({
          where: { status: SupplierStatus.APPROVED },
          select: {
            id: true,
            commercialName: true,
            products: {
              select: {
                inventory: {
                  select: { updatedAt: true },
                  orderBy: { updatedAt: "desc" },
                  take: 1,
                },
              },
            },
          },
          orderBy: { commercialName: "asc" },
        }),
      ]);

      const suppliers = {
        total: supplierCounts.reduce((s, r) => s + r._count._all, 0),
        pending:
          supplierCounts.find((r) => r.status === SupplierStatus.PENDING)?._count
            ._all ?? 0,
        approved:
          supplierCounts.find((r) => r.status === SupplierStatus.APPROVED)?._count
            ._all ?? 0,
        rejected:
          supplierCounts.find((r) => r.status === SupplierStatus.REJECTED)?._count
            ._all ?? 0,
      };

      const monthMap = new Map<string, number>();
      const supplierMap = new Map<string, number>();
      for (const sale of recentSales) {
        const d = sale.createdAt;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        monthMap.set(key, (monthMap.get(key) ?? 0) + sale.totalCents);
        const name = sale.supplier.commercialName;
        supplierMap.set(name, (supplierMap.get(name) ?? 0) + sale.totalCents);
      }

      const salesByMonth = [...monthMap.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-6)
        .map(([month, totalCents]) => ({ month, totalCents }));

      const topSuppliers = [...supplierMap.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, totalCents]) => ({ name, totalCents }));

      const dashboardFinancials = allSalesFinancials.reduce(
        (acc, sale) => {
          const costOfSaleCents = Math.round(
            sale.totalCents * sale.supplier.costOfSaleRate
          );
          const utilityCents = Math.max(0, sale.totalCents - costOfSaleCents);
          const commissionCents = Math.round(
            utilityCents * sale.supplier.commissionRate
          );
          acc.commissionCents += commissionCents;
          acc.netCents += Math.max(0, sale.totalCents - commissionCents);
          return acc;
        },
        { commissionCents: 0, netCents: 0 }
      );

      const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
      const now = Date.now();
      const supplierUpdates = supplierInventoryRows.map((supplier) => {
        const dates = supplier.products
          .map((product) => product.inventory[0]?.updatedAt)
          .filter((value): value is Date => !!value);
        const lastUpdatedAt = dates.reduce<Date | null>((latest, value) => {
          if (!latest || value > latest) return value;
          return latest;
        }, null);
        return {
          supplierId: supplier.id,
          name: supplier.commercialName,
          lastUpdatedAt: lastUpdatedAt?.toISOString() ?? null,
          updatedLast7d: lastUpdatedAt
            ? now - lastUpdatedAt.getTime() <= sevenDaysMs
            : false,
        };
      });

      res.json({
        suppliers,
        productCount,
        branchCount,
        sales: {
          count: salesAgg._count._all,
          totalCents: salesAgg._sum.totalCents ?? 0,
          commissionCents: dashboardFinancials.commissionCents,
          netCents: dashboardFinancials.netCents,
        },
        salesByMonth,
        topSuppliers,
        supplierUpdates,
      });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.get(
  "/admin/earnings",
  authRequired,
  requireRole(Role.ADMIN),
  async (_req, res, next) => {
    try {
      const [salesAgg, allForAgg, sales] = await Promise.all([
        prisma.simSale.aggregate({
          _count: { _all: true },
          _sum: {
            totalCents: true,
            commissionCents: true,
            supplierNetCents: true,
          },
          _avg: { commissionRate: true },
        }),
        prisma.simSale.findMany({
          select: {
            createdAt: true,
            orderRef: true,
            customerName: true,
            customerEmail: true,
            customerUserId: true,
            commissionCents: true,
            commissionRate: true,
            supplierNetCents: true,
            totalCents: true,
            supplierId: true,
            supplier: {
              select: {
                commercialName: true,
                costOfSaleRate: true,
                commissionRate: true,
              },
            },
          },
        }),
        prisma.simSale.findMany({
          orderBy: { createdAt: "desc" },
          take: 100,
          include: {
            supplier: {
              select: {
                id: true,
                commercialName: true,
                costOfSaleRate: true,
                commissionRate: true,
              },
            },
            branch: { select: { name: true, city: true } },
            items: {
              include: {
                product: { select: { name: true, slug: true } },
              },
            },
          },
        }),
      ]);

      const ivaRate = 0.16;
      const financialsForSale = (sale: {
        totalCents: number;
        supplier: { costOfSaleRate: number; commissionRate: number };
      }) => {
        const costOfSaleCents = Math.round(
          sale.totalCents * sale.supplier.costOfSaleRate
        );
        const utilityCents = Math.max(0, sale.totalCents - costOfSaleCents);
        const commissionRate = sale.supplier.commissionRate;
        const commissionCents = Math.round(utilityCents * commissionRate);
        const ivaOnCommissionCents = Math.round(commissionCents * ivaRate);
        return {
          grossCents: sale.totalCents,
          costOfSaleCents,
          marginCents: utilityCents,
          commissionCents,
          ivaOnCommissionCents,
          supplierNetCents: Math.max(0, sale.totalCents - commissionCents),
          commissionRate,
        };
      };

      const monthMap = new Map<
        string,
        { commissionCents: number; totalCents: number; count: number }
      >();
      const supplierMap = new Map<
        string,
        {
          supplierId: string;
          name: string;
          commissionCents: number;
          costOfSaleCents: number;
          marginCents: number;
          ivaOnCommissionCents: number;
          totalCents: number;
          supplierNetCents: number;
          commissionRateSum: number;
          count: number;
          orderRefs: Set<string>;
        }
      >();
      const customerMap = new Map<
        string,
        {
          customerId: string | null;
          name: string;
          email: string | null;
          totalCents: number;
          commissionCents: number;
          count: number;
          orderRefs: Set<string>;
        }
      >();

      for (const sale of allForAgg) {
        const money = financialsForSale(sale);
        const d = sale.createdAt;
        const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const m = monthMap.get(month) ?? {
          commissionCents: 0,
          totalCents: 0,
          count: 0,
        };
        m.commissionCents += money.commissionCents;
        m.totalCents += sale.totalCents;
        m.count += 1;
        monthMap.set(month, m);

        const sid = sale.supplierId;
        const s = supplierMap.get(sid) ?? {
          supplierId: sid,
          name: sale.supplier.commercialName,
          commissionCents: 0,
          costOfSaleCents: 0,
          marginCents: 0,
          ivaOnCommissionCents: 0,
          totalCents: 0,
          supplierNetCents: 0,
          commissionRateSum: 0,
          count: 0,
          orderRefs: new Set<string>(),
        };
        s.commissionCents += money.commissionCents;
        s.costOfSaleCents += money.costOfSaleCents;
        s.marginCents += money.marginCents;
        s.ivaOnCommissionCents += money.ivaOnCommissionCents;
        s.totalCents += sale.totalCents;
        s.supplierNetCents += money.supplierNetCents;
        s.commissionRateSum += money.commissionRate;
        s.count += 1;
        s.orderRefs.add(sale.orderRef);
        supplierMap.set(sid, s);

        const customerKey =
          sale.customerUserId ?? sale.customerEmail ?? `invitado:${sale.customerName ?? "sin-nombre"}`;
        const customer = customerMap.get(customerKey) ?? {
          customerId: sale.customerUserId,
          name: sale.customerName ?? "Invitado",
          email: sale.customerEmail,
          totalCents: 0,
          commissionCents: 0,
          count: 0,
          orderRefs: new Set<string>(),
        };
        customer.totalCents += sale.totalCents;
        customer.commissionCents += money.commissionCents;
        customer.count += 1;
        customer.orderRefs.add(sale.orderRef);
        customerMap.set(customerKey, customer);
      }

      const commissionByMonth = [...monthMap.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-12)
        .map(([month, row]) => ({
          month,
          commissionCents: row.commissionCents,
          totalCents: row.totalCents,
          count: row.count,
        }));

      const bySupplier = [...supplierMap.values()]
        .sort((a, b) => b.totalCents - a.totalCents)
        .map((row, index) => {
          const avgCommissionRate = row.count
            ? row.commissionRateSum / row.count
            : 0;
          return {
            supplierId: row.supplierId,
            rank: index + 1,
            name: row.name,
            commissionCents: row.commissionCents,
            ivaOnCommissionCents: row.ivaOnCommissionCents,
            costOfSaleCents: row.costOfSaleCents,
            marginCents: row.marginCents,
            totalCents: row.totalCents,
            supplierNetCents: row.supplierNetCents,
            count: row.count,
            orderCount: row.orderRefs.size,
            avgOrderCents: row.orderRefs.size
              ? Math.round(row.totalCents / row.orderRefs.size)
              : 0,
            avgCommissionRate,
            adminSharePct:
              row.marginCents > 0
                ? Number(((row.commissionCents / row.marginCents) * 100).toFixed(1))
                : 0,
            incentive:
              index === 0
                ? "Proveedor top: ofrecer menor comision temporal o posicion destacada."
                : row.orderRefs.size >= 3
                  ? "Buen volumen: ofrecer campana destacada para mantener crecimiento."
                  : "En crecimiento: sugerir capacitacion y mejora de catalogo.",
          };
        });

      const summaryTotals = allForAgg.reduce(
        (acc, sale) => {
          const money = financialsForSale(sale);
          acc.grossCents += money.grossCents;
          acc.costOfSaleCents += money.costOfSaleCents;
          acc.marginCents += money.marginCents;
          acc.platformEarningsCents += money.commissionCents;
          acc.ivaOnCommissionCents += money.ivaOnCommissionCents;
          acc.paidToSuppliersCents += money.supplierNetCents;
          acc.commissionRateSum += money.commissionRate;
          acc.count += 1;
          return acc;
        },
        {
          grossCents: 0,
          costOfSaleCents: 0,
          marginCents: 0,
          platformEarningsCents: 0,
          ivaOnCommissionCents: 0,
          paidToSuppliersCents: 0,
          commissionRateSum: 0,
          count: 0,
        }
      );

      const topCustomers = [...customerMap.values()]
        .sort((a, b) => b.totalCents - a.totalCents)
        .slice(0, 10)
        .map((row, index) => ({
          rank: index + 1,
          customerId: row.customerId,
          name: row.name,
          email: row.email,
          totalCents: row.totalCents,
          commissionCents: row.commissionCents,
          lineCount: row.count,
          orderCount: row.orderRefs.size,
          avgOrderCents: row.orderRefs.size
            ? Math.round(row.totalCents / row.orderRefs.size)
            : 0,
          incentive:
            index === 0
              ? "Cliente top: ofrecer cupon VIP o envio preferente."
              : row.orderRefs.size >= 3
                ? "Cliente recurrente: enviar cupon de recompra."
                : "Cliente con alto ticket: recomendar productos relacionados.",
        }));

      res.json({
        summary: {
          orderCount: salesAgg._count._all,
          ...summaryTotals,
          avgCommissionRate: summaryTotals.count
            ? summaryTotals.commissionRateSum / summaryTotals.count
            : 0.1,
        },
        commissionByMonth,
        bySupplier,
        topCustomers,
        sales: sales.map((sale) => ({
          ...(() => {
            const money = financialsForSale(sale);
            return {
              id: sale.id,
              orderRef: sale.orderRef,
              createdAt: sale.createdAt,
              customerName: sale.customerName,
              customerEmail: sale.customerEmail,
              totalCents: sale.totalCents,
              costOfSaleCents: money.costOfSaleCents,
              marginCents: money.marginCents,
              commissionCents: money.commissionCents,
              ivaOnCommissionCents: money.ivaOnCommissionCents,
              commissionRate: money.commissionRate,
              supplierNetCents: money.supplierNetCents,
              supplier: sale.supplier,
              branch: sale.branch,
              items: sale.items.map((i) => ({
                quantity: i.quantity,
                lineTotalCents: i.lineTotalCents,
                product: i.product,
              })),
            };
          })(),
        })),
      });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.get("/admin/suppliers", authRequired, requireRole(Role.ADMIN), async (_req, res, next) => {
  try {
    const suppliers = await prisma.supplierProfile.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            status: true,
            createdAt: true,
          },
        },
      },
      orderBy: { commercialName: "asc" },
    });
    res.json(suppliers);
  } catch (e) {
    next(e);
  }
});

apiRouter.get(
  "/admin/customers",
  authRequired,
  requireRole(Role.ADMIN),
  async (_req, res, next) => {
    try {
      const customers = await prisma.user.findMany({
        where: { role: Role.CUSTOMER },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          status: true,
          createdAt: true,
          _count: { select: { orders: true } },
        },
        orderBy: { createdAt: "desc" },
      });
      res.json(
        customers.map((c) => ({
          id: c.id,
          name: c.name,
          email: c.email,
          phone: c.phone,
          address: c.address,
          status: c.status,
          createdAt: c.createdAt,
          orderCount: c._count.orders,
        }))
      );
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.post(
  "/admin/customers/:id/toggle",
  authRequired,
  requireRole(Role.ADMIN),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const user = await prisma.user.findUnique({ where: { id } });
      if (!user || user.role !== Role.CUSTOMER) {
        throw Object.assign(new Error("Cliente no encontrado"), { status: 404 });
      }
      const nextStatus =
        user.status === AccountStatus.ACTIVE
          ? AccountStatus.DISABLED
          : AccountStatus.ACTIVE;
      await prisma.user.update({
        where: { id },
        data: { status: nextStatus },
      });
      res.json({ ok: true, status: nextStatus });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.post(
  "/admin/suppliers/:id/approve",
  authRequired,
  requireRole(Role.ADMIN),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const supplier = await prisma.supplierProfile.update({
        where: { id },
        data: { status: SupplierStatus.APPROVED, approvedAt: new Date() },
        include: { user: true },
      });
      await prisma.user.update({
        where: { id: supplier.userId },
        data: { status: AccountStatus.ACTIVE },
      });
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.post(
  "/admin/suppliers/:id/reject",
  authRequired,
  requireRole(Role.ADMIN),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const body = z.object({ reason: z.string().min(3).max(200) }).parse(req.body);
      const supplier = await prisma.supplierProfile.update({
        where: { id },
        data: {
          status: SupplierStatus.REJECTED,
          rejectedAt: new Date(),
          rejectionReason: body.reason,
        },
      });
      await prisma.user.update({
        where: { id: supplier.userId },
        data: { status: AccountStatus.DISABLED },
      });
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.post(
  "/admin/suppliers/:id/toggle",
  authRequired,
  requireRole(Role.ADMIN),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const supplier = await prisma.supplierProfile.findUnique({
        where: { id },
        select: { userId: true },
      });
      if (!supplier)
        throw Object.assign(new Error("Proveedor no encontrado"), { status: 404 });

      const user = await prisma.user.findUnique({ where: { id: supplier.userId } });
      if (!user)
        throw Object.assign(new Error("Usuario no encontrado"), { status: 404 });

      const nextStatus =
        user.status === AccountStatus.DISABLED
          ? AccountStatus.ACTIVE
          : AccountStatus.DISABLED;

      await prisma.user.update({
        where: { id: user.id },
        data: { status: nextStatus },
      });

      res.json({ ok: true, status: nextStatus });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.patch(
  "/admin/suppliers/:id/financials",
  authRequired,
  requireRole(Role.ADMIN),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const input = z
        .object({
          costOfSalePct: z.number().min(0).max(100),
          commissionPct: z.number().min(0).max(100),
        })
        .parse(req.body);

      const supplier = await prisma.supplierProfile.update({
        where: { id },
        data: {
          costOfSaleRate: input.costOfSalePct / 100,
          commissionRate: input.commissionPct / 100,
        },
        select: {
          id: true,
          costOfSaleRate: true,
          commissionRate: true,
        },
      });

      res.json(supplier);
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.delete(
  "/admin/suppliers/:id",
  authRequired,
  requireRole(Role.ADMIN),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const supplier = await prisma.supplierProfile.findUnique({
        where: { id },
        select: { userId: true },
      });
      if (!supplier)
        throw Object.assign(new Error("Proveedor no encontrado"), { status: 404 });

      // Delete user -> cascades supplierProfile, branches, products, inventory, etc.
      await prisma.user.delete({ where: { id: supplier.userId } });
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.post(
  "/admin/upload",
  authRequired,
  requireRole(Role.ADMIN),
  async (req, res, next) => {
    try {
      const input = z
        .object({
          base64: z.string().min(1),
          mimeType: z.string().min(1),
          fileName: z.string().optional(),
        })
        .parse(req.body);
      const url = await storeProductImage(input);
      res.status(201).json({ url });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.get(
  "/admin/catalog",
  authRequired,
  requireRole(Role.ADMIN),
  async (_req, res, next) => {
    try {
      const [products, branches, suppliers, inventoryRows] = await Promise.all([
        prisma.product.findMany({
          include: {
            supplier: { select: { id: true, commercialName: true } },
            category: { select: { id: true, name: true, slug: true } },
            images: { orderBy: { sortOrder: "asc" } },
            inventory: {
              include: {
                branch: {
                  select: { id: true, name: true, city: true, state: true },
                },
              },
              orderBy: [{ branch: { name: "asc" } }, { updatedAt: "desc" }],
            },
          },
          orderBy: { updatedAt: "desc" },
        }),
        prisma.branch.findMany({
          include: {
            supplier: { select: { id: true, commercialName: true } },
          },
          orderBy: [{ supplier: { commercialName: "asc" } }, { name: "asc" }],
        }),
        prisma.supplierProfile.findMany({
          select: { id: true, commercialName: true, status: true },
          orderBy: { commercialName: "asc" },
        }),
        prisma.inventory.findMany({
          select: { updatedAt: true },
        }),
      ]);

      const now = Date.now();
      const dayMs = 24 * 60 * 60 * 1000;
      const lastUpdatedAt =
        inventoryRows.reduce<Date | null>((latest, row) => {
          if (!latest || row.updatedAt > latest) return row.updatedAt;
          return latest;
        }, null) ?? null;
      const totalAgeHours =
        inventoryRows.reduce((sum, row) => sum + (now - row.updatedAt.getTime()), 0) /
        (1000 * 60 * 60);
      const inventoryStats = {
        totalRows: inventoryRows.length,
        lastUpdatedAt: lastUpdatedAt?.toISOString() ?? null,
        updatedLast24h: inventoryRows.filter(
          (row) => now - row.updatedAt.getTime() <= dayMs
        ).length,
        updatedLast7d: inventoryRows.filter(
          (row) => now - row.updatedAt.getTime() <= 7 * dayMs
        ).length,
        averageAgeHours: inventoryRows.length
          ? Number((totalAgeHours / inventoryRows.length).toFixed(1))
          : null,
      };

      res.json({ products, branches, suppliers, inventoryStats });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.post(
  "/admin/products",
  authRequired,
  requireRole(Role.ADMIN),
  async (req, res, next) => {
    try {
      const input = z
        .object({
          supplierId: z.string().min(1),
          name: z.string().min(2),
          slug: z.string().min(2),
          description: z.string(),
          categoryId: z.string().min(1),
          color: z.string().optional(),
          materialType: z.string().optional(),
          unit: z.nativeEnum(UnitOfSale),
          active: z.boolean().optional(),
          imageUrl: imageUrlSchema,
        })
        .parse(req.body);

      const { imageUrl, ...productData } = input;
      const product = await prisma.product.create({
        data: productData,
      });

      if (imageUrl) {
        await prisma.productImage.create({
          data: {
            productId: product.id,
            url: imageUrl,
            sortOrder: 0,
            alt: product.name,
          },
        });
      }

      const created = await prisma.product.findUnique({
        where: { id: product.id },
        include: {
          supplier: { select: { id: true, commercialName: true } },
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: "asc" } },
          inventory: { include: { branch: true } },
        },
      });
      res.status(201).json(created);
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.put(
  "/admin/products/:id",
  authRequired,
  requireRole(Role.ADMIN),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const input = z
        .object({
          name: z.string().min(2).optional(),
          slug: z.string().min(2).optional(),
          description: z.string().optional(),
          categoryId: z.string().min(1).optional(),
          color: z.string().optional(),
          materialType: z.string().optional(),
          unit: z.nativeEnum(UnitOfSale).optional(),
          active: z.boolean().optional(),
          imageUrl: imageUrlSchema,
        })
        .parse(req.body);

      const existing = await prisma.product.findUnique({ where: { id } });
      if (!existing)
        throw Object.assign(new Error("Producto no encontrado"), { status: 404 });

      const { imageUrl, ...productData } = input;
      const product = await prisma.product.update({
        where: { id },
        data: productData,
        include: { images: { orderBy: { sortOrder: "asc" } } },
      });

      if (imageUrl !== undefined) {
        const first = product.images[0];
        if (imageUrl) {
          if (first) {
            await prisma.productImage.update({
              where: { id: first.id },
              data: { url: imageUrl, alt: product.name },
            });
          } else {
            await prisma.productImage.create({
              data: { productId: id, url: imageUrl, sortOrder: 0, alt: product.name },
            });
          }
        } else if (first) {
          await prisma.productImage.delete({ where: { id: first.id } });
        }
      }

      const updated = await prisma.product.findUnique({
        where: { id },
        include: {
          supplier: { select: { id: true, commercialName: true } },
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: "asc" } },
          inventory: { include: { branch: true } },
        },
      });
      res.json(updated);
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.delete(
  "/admin/products/:id",
  authRequired,
  requireRole(Role.ADMIN),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const existing = await prisma.product.findUnique({ where: { id } });
      if (!existing)
        throw Object.assign(new Error("Producto no encontrado"), { status: 404 });

      await prisma.product.delete({ where: { id } });
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.put(
  "/admin/inventory",
  authRequired,
  requireRole(Role.ADMIN),
  async (req, res, next) => {
    try {
      const input = z
        .object({
          productId: z.string().min(1),
          branchId: z.string().min(1),
          priceCents: z.number().int().nonnegative(),
          stock: z.number().int().nonnegative(),
          active: z.boolean().optional(),
        })
        .parse(req.body);

      const [product, branch] = await Promise.all([
        prisma.product.findUnique({ where: { id: input.productId } }),
        prisma.branch.findUnique({ where: { id: input.branchId } }),
      ]);
      if (!product)
        throw Object.assign(new Error("Producto invÃ¡lido"), { status: 404 });
      if (!branch)
        throw Object.assign(new Error("Sucursal invÃ¡lida"), { status: 404 });
      if (product.supplierId !== branch.supplierId) {
        throw Object.assign(
          new Error("La sucursal debe pertenecer al proveedor del producto"),
          { status: 400 }
        );
      }

      const inv = await prisma.inventory.upsert({
        where: {
          productId_branchId: {
            productId: input.productId,
            branchId: input.branchId,
          },
        },
        update: {
          priceCents: input.priceCents,
          stock: input.stock,
          active: input.active ?? true,
        },
        create: {
          productId: input.productId,
          branchId: input.branchId,
          priceCents: input.priceCents,
          stock: input.stock,
          active: input.active ?? true,
        },
        include: { branch: true },
      });

      res.json(inv);
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.put(
  "/admin/sales/:id/status",
  authRequired,
  requireRole(Role.ADMIN),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const input = z
        .object({
          status: z.nativeEnum(OrderStatus),
          trackingCode: z.string().max(80).optional(),
          statusNote: z.string().max(240).optional(),
        })
        .parse(req.body);

      const existing = await prisma.simSale.findUnique({ where: { id } });
      if (!existing)
        throw Object.assign(new Error("Pedido no encontrado"), { status: 404 });

      const sale = await prisma.simSale.update({
        where: { id },
        data: {
          status: input.status,
          trackingCode: input.trackingCode || null,
          statusNote: input.statusNote || null,
          statusUpdatedAt: new Date(),
        },
      });
      res.json(sale);
    } catch (e) {
      next(e);
    }
  }
);

// ---------- Provider (supplier) ----------
apiRouter.post(
  "/provider/upload",
  authRequired,
  requireRole(Role.PROVIDER),
  async (req: AuthedRequest, res, next) => {
    try {
      const input = z
        .object({
          base64: z.string().min(1),
          mimeType: z.string().min(1),
          fileName: z.string().optional(),
        })
        .parse(req.body);
      const url = await storeProductImage(input);
      res.status(201).json({ url });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.get(
  "/provider/me",
  authRequired,
  requireRole(Role.PROVIDER),
  async (req: AuthedRequest, res, next) => {
    try {
      const supplierId = req.user?.supplierId;
      if (!supplierId) throw Object.assign(new Error("Proveedor inválido"), { status: 400 });
      const supplier = await prisma.supplierProfile.findUnique({
        where: { id: supplierId },
        include: { branches: true },
      });
      res.json(supplier);
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.put(
  "/provider/bank-account",
  authRequired,
  requireRole(Role.PROVIDER),
  async (req: AuthedRequest, res, next) => {
    try {
      const supplierId = req.user?.supplierId;
      if (!supplierId)
        throw Object.assign(new Error("Proveedor inválido"), { status: 400 });

      const input = z
        .object({
          bankName: z.string().trim().min(2).max(80),
          bankAccountHolder: z.string().trim().min(2).max(120),
          bankAccountNumber: z.string().trim().min(6).max(30),
          bankClabe: z.string().trim().regex(/^\d{18}$/, "La CLABE debe tener 18 digitos"),
        })
        .parse(req.body);

      const supplier = await prisma.supplierProfile.update({
        where: { id: supplierId },
        data: input,
        select: {
          id: true,
          bankName: true,
          bankAccountHolder: true,
          bankAccountNumber: true,
          bankClabe: true,
        },
      });

      res.json(supplier);
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.post(
  "/provider/branches",
  authRequired,
  requireRole(Role.PROVIDER),
  async (req: AuthedRequest, res, next) => {
    try {
      const supplierId = req.user?.supplierId;
      if (!supplierId) throw Object.assign(new Error("Proveedor inválido"), { status: 400 });
      const input = z
        .object({
          name: z.string().min(2),
          address: z.string().min(5),
          city: z.string().min(2),
          state: z.string().min(2),
          zip: z.string().optional(),
          phone: z.string().optional(),
          hours: z.string().optional(),
          lat: z.number().optional(),
          lng: z.number().optional(),
          active: z.boolean().optional(),
        })
        .parse(req.body);
      const branch = await prisma.branch.create({
        data: { supplierId, ...input },
      });
      res.status(201).json(branch);
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.put(
  "/provider/branches/:id",
  authRequired,
  requireRole(Role.PROVIDER),
  async (req: AuthedRequest, res, next) => {
    try {
      const supplierId = req.user?.supplierId;
      if (!supplierId)
        throw Object.assign(new Error("Proveedor inválido"), { status: 400 });
      const id = String(req.params.id);

      const input = z
        .object({
          name: z.string().min(2).optional(),
          address: z.string().min(5).optional(),
          city: z.string().min(2).optional(),
          state: z.string().min(2).optional(),
          zip: z.string().optional(),
          phone: z.string().optional(),
          hours: z.string().optional(),
          lat: z.number().optional(),
          lng: z.number().optional(),
          active: z.boolean().optional(),
        })
        .parse(req.body);

      const existing = await prisma.branch.findFirst({ where: { id, supplierId } });
      if (!existing)
        throw Object.assign(new Error("Sucursal no encontrada"), { status: 404 });

      const branch = await prisma.branch.update({
        where: { id },
        data: input,
      });
      res.json(branch);
    } catch (e) {
      next(e);
    }
  }
);

// Provider products + inventory (MVP CRUD)
apiRouter.get(
  "/provider/products",
  authRequired,
  requireRole(Role.PROVIDER),
  async (req: AuthedRequest, res, next) => {
    try {
      const supplierId = req.user?.supplierId;
      if (!supplierId)
        throw Object.assign(new Error("Proveedor inválido"), { status: 400 });

      const products = await prisma.product.findMany({
        where: { supplierId },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: "asc" } },
          inventory: {
            include: { branch: { select: { id: true, name: true, city: true, state: true } } },
            orderBy: { updatedAt: "desc" },
          },
        },
        orderBy: { updatedAt: "desc" },
      });
      res.json(products);
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.post(
  "/provider/products",
  authRequired,
  requireRole(Role.PROVIDER),
  async (req: AuthedRequest, res, next) => {
    try {
      const supplierId = req.user?.supplierId;
      if (!supplierId)
        throw Object.assign(new Error("Proveedor inválido"), { status: 400 });

      const input = z
        .object({
          name: z.string().min(2),
          slug: z.string().min(2),
          description: z.string(),
          categoryId: z.string().min(1),
          color: z.string().optional(),
          materialType: z.string().optional(),
          unit: z.nativeEnum(UnitOfSale),
          active: z.boolean().optional(),
          imageUrl: imageUrlSchema,
        })
        .parse(req.body);

      const product = await prisma.product.create({
        data: {
          supplierId,
          name: input.name,
          slug: input.slug,
          description: input.description,
          categoryId: input.categoryId,
          color: input.color,
          materialType: input.materialType,
          unit: input.unit,
          active: input.active ?? true,
          images: input.imageUrl
            ? { create: { url: input.imageUrl, sortOrder: 0, alt: input.name } }
            : undefined,
        },
        include: { images: true },
      });
      res.status(201).json(product);
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.put(
  "/provider/products/:id",
  authRequired,
  requireRole(Role.PROVIDER),
  async (req: AuthedRequest, res, next) => {
    try {
      const supplierId = req.user?.supplierId;
      if (!supplierId)
        throw Object.assign(new Error("Proveedor inválido"), { status: 400 });
      const id = String(req.params.id);

      const input = z
        .object({
          name: z.string().min(2).optional(),
          slug: z.string().min(2).optional(),
          description: z.string().optional(),
          categoryId: z.string().min(1).optional(),
          color: z.string().optional(),
          materialType: z.string().optional(),
          unit: z.nativeEnum(UnitOfSale).optional(),
          active: z.boolean().optional(),
          imageUrl: imageUrlSchema,
        })
        .parse(req.body);

      const existing = await prisma.product.findFirst({ where: { id, supplierId } });
      if (!existing)
        throw Object.assign(new Error("Producto no encontrado"), { status: 404 });

      const { imageUrl, ...productData } = input;
      const product = await prisma.product.update({
        where: { id },
        data: productData,
        include: { images: { orderBy: { sortOrder: "asc" } } },
      });

      if (imageUrl) {
        const first = product.images[0];
        if (first) {
          await prisma.productImage.update({
            where: { id: first.id },
            data: { url: imageUrl, alt: product.name },
          });
        } else {
          await prisma.productImage.create({
            data: { productId: id, url: imageUrl, sortOrder: 0, alt: product.name },
          });
        }
      }

      const updated = await prisma.product.findUnique({
        where: { id },
        include: {
          category: true,
          images: { orderBy: { sortOrder: "asc" } },
          inventory: { include: { branch: true } },
        },
      });
      res.json(updated);
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.delete(
  "/provider/products/:id",
  authRequired,
  requireRole(Role.PROVIDER),
  async (req: AuthedRequest, res, next) => {
    try {
      const supplierId = req.user?.supplierId;
      if (!supplierId)
        throw Object.assign(new Error("Proveedor inválido"), { status: 400 });
      const id = String(req.params.id);

      const existing = await prisma.product.findFirst({ where: { id, supplierId } });
      if (!existing)
        throw Object.assign(new Error("Producto no encontrado"), { status: 404 });

      await prisma.product.delete({ where: { id } });
      res.json({ ok: true });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.put(
  "/provider/inventory",
  authRequired,
  requireRole(Role.PROVIDER),
  async (req: AuthedRequest, res, next) => {
    try {
      const supplierId = req.user?.supplierId;
      if (!supplierId)
        throw Object.assign(new Error("Proveedor inválido"), { status: 400 });

      const input = z
        .object({
          productId: z.string().min(1),
          branchId: z.string().min(1),
          priceCents: z.number().int().nonnegative(),
          stock: z.number().int().nonnegative(),
          active: z.boolean().optional(),
        })
        .parse(req.body);

      const [product, branch] = await Promise.all([
        prisma.product.findFirst({ where: { id: input.productId, supplierId } }),
        prisma.branch.findFirst({ where: { id: input.branchId, supplierId } }),
      ]);
      if (!product) throw Object.assign(new Error("Producto inválido"), { status: 404 });
      if (!branch) throw Object.assign(new Error("Sucursal inválida"), { status: 404 });

      const inv = await prisma.inventory.upsert({
        where: { productId_branchId: { productId: input.productId, branchId: input.branchId } },
        update: {
          priceCents: input.priceCents,
          stock: input.stock,
          active: input.active ?? true,
        },
        create: {
          productId: input.productId,
          branchId: input.branchId,
          priceCents: input.priceCents,
          stock: input.stock,
          active: input.active ?? true,
        },
        include: { branch: true },
      });

      res.json(inv);
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.get(
  "/provider/sales",
  authRequired,
  requireRole(Role.PROVIDER),
  async (req: AuthedRequest, res, next) => {
    try {
      const supplierId = req.user?.supplierId;
      if (!supplierId)
        throw Object.assign(new Error("Proveedor inválido"), { status: 400 });

      const sales = await prisma.simSale.findMany({
        where: { supplierId },
        include: {
          branch: { select: { id: true, name: true, city: true } },
          items: {
            include: {
              product: { select: { id: true, name: true, slug: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      });

      const summary = {
        count: sales.length,
        totalCents: sales.reduce((s, x) => s + x.totalCents, 0),
        commissionCents: sales.reduce((s, x) => s + x.commissionCents, 0),
        netCents: sales.reduce((s, x) => s + x.supplierNetCents, 0),
      };

      res.json({ summary, sales });
    } catch (e) {
      next(e);
    }
  }
);

apiRouter.put(
  "/provider/sales/:id/status",
  authRequired,
  requireRole(Role.PROVIDER),
  async (req: AuthedRequest, res, next) => {
    try {
      const supplierId = req.user?.supplierId;
      if (!supplierId)
        throw Object.assign(new Error("Proveedor invÃ¡lido"), { status: 400 });

      const id = String(req.params.id);
      const input = z
        .object({
          status: z.nativeEnum(OrderStatus),
          trackingCode: z.string().max(80).optional(),
          statusNote: z.string().max(240).optional(),
        })
        .parse(req.body);

      const existing = await prisma.simSale.findFirst({
        where: { id, supplierId },
      });
      if (!existing)
        throw Object.assign(new Error("Pedido no encontrado"), { status: 404 });

      const sale = await prisma.simSale.update({
        where: { id },
        data: {
          status: input.status,
          trackingCode: input.trackingCode || null,
          statusNote: input.statusNote || null,
          statusUpdatedAt: new Date(),
        },
        include: {
          branch: { select: { id: true, name: true, city: true } },
          items: {
            include: {
              product: { select: { id: true, name: true, slug: true } },
            },
          },
        },
      });
      res.json(sale);
    } catch (e) {
      next(e);
    }
  }
);
