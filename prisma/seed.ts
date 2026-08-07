import "dotenv/config";
import {
  AccountStatus,
  Role,
  SupplierStatus,
  UnitOfSale,
} from "@prisma/client";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { siteContentList } from "../lib/site-content";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function productImageUrl(categorySlug: string) {
  return `/images/categorias/${categorySlug}.png`;
}

type ProductSeed = {
  name: string;
  slug: string;
  description: string;
  categorySlug: string;
  unit: UnitOfSale;
  color: string;
  materialType: string;
  priceCents: number;
  stock: number;
};

function makeProductSeeds(
  categorySlug: string,
  unit: UnitOfSale,
  descriptionTail: string,
  rows: Array<[name: string, color: string, material: string, priceCents: number, stock: number]>
): ProductSeed[] {
  return rows.map(([name, color, materialType, priceCents, stock]) => ({
    name,
    slug: slugify(name),
    description: `${name}. ${descriptionTail}`,
    categorySlug,
    unit,
    color,
    materialType,
    priceCents,
    stock,
  }));
}

async function main() {
  for (const content of siteContentList) {
    await prisma.siteContent.upsert({
      where: { key: content.key },
      update: {
        label: content.label,
        title: content.title,
        subtitle: content.subtitle,
        heading: content.heading,
        body: content.body,
        secondaryBody: content.secondaryBody ?? null,
        ctaLabel: content.ctaLabel ?? null,
      },
      create: {
        key: content.key,
        label: content.label,
        title: content.title,
        subtitle: content.subtitle,
        heading: content.heading,
        body: content.body,
        secondaryBody: content.secondaryBody ?? null,
        ctaLabel: content.ctaLabel ?? null,
      },
    });
  }

  await prisma.simSaleItem.deleteMany();
  await prisma.simSale.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.supplierProfile.deleteMany();
  await prisma.termsAcceptance.deleteMany();
  await prisma.category.deleteMany({ where: { slug: "telas" } });
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [
          "admin@hilo-connect.local",
          "proveedor@hilo-connect.local",
          "proveedor-pendiente@hilo-connect.local",
          "cliente@hilo-connect.local",
        ],
      },
    },
  });

  const terms = await prisma.termsDocument.upsert({
    where: { version: "v1" },
    update: {},
    create: {
      version: "v1",
      title: "Términos y Condiciones — hilo-connect",
      content:
        "Políticas de uso, responsabilidades, comisiones simuladas por venta (10%), suspensión de cuentas y protección de datos. Este documento es para fines escolares (MVP).",
    },
  });

  const categorySeeds = [
    { name: "Hilos", slug: "hilos" },
    { name: "Carretes y bobinas", slug: "carretes-y-bobinas" },
    { name: "Agujas", slug: "agujas" },
    { name: "Accesorios de costura", slug: "accesorios-de-costura" },
    { name: "Cierres y deslizadores", slug: "cierres-y-deslizadores" },
    { name: "Cintas y elásticos", slug: "cintas-y-elasticos" },
    { name: "Herramientas", slug: "herramientas" },
  ];

  const categoryBySlug: Record<string, { id: string }> = {};
  for (const c of categorySeeds) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name },
      create: { name: c.name, slug: c.slug },
    });
    categoryBySlug[c.slug] = { id: row.id };
  }

  const adminPassword = "Admin1234!";
  const supplierPassword = "Proveedor1234!";
  const pendingPassword = "Pendiente1234!";
  const customerPassword = "Cliente1234!";

  const [adminHash, supplierHash, pendingHash, customerHash] = await Promise.all([
    bcrypt.hash(adminPassword, 10),
    bcrypt.hash(supplierPassword, 10),
    bcrypt.hash(pendingPassword, 10),
    bcrypt.hash(customerPassword, 10),
  ]);

  const admin = await prisma.user.create({
    data: {
      email: "admin@hilo-connect.local",
      passwordHash: adminHash,
      name: "Admin",
      role: Role.ADMIN,
      status: AccountStatus.ACTIVE,
      address: "Oficina administrativa hilo-connect, CDMX",
    },
  });

  await prisma.termsAcceptance.create({
    data: { userId: admin.id, termsId: terms.id },
  });

  const supplierUser = await prisma.user.create({
    data: {
      email: "proveedor@hilo-connect.local",
      passwordHash: supplierHash,
      name: "Proveedor Demo",
      role: Role.PROVIDER,
      status: AccountStatus.ACTIVE,
      address: "Av. Insurgentes Sur 1234, Del Valle, CDMX",
    },
  });

  const supplier = await prisma.supplierProfile.create({
    data: {
      userId: supplierUser.id,
      commercialName: "Textiles del Centro",
      legalName: "Textiles del Centro S.A. de C.V.",
      rfc: "HIC010101AAA",
      fiscalAddress: "Av. Insurgentes Sur 1234, Del Valle, CDMX",
      status: SupplierStatus.APPROVED,
      approvedAt: new Date(),
      termsAcceptedAt: new Date(),
      bankName: "BBVA",
      bankAccountHolder: "Textiles del Centro S.A. de C.V.",
      bankAccountNumber: "0123456789",
      bankClabe: "012180001234567890",
    },
  });

  await prisma.subscription.create({
    data: { supplierId: supplier.id, planName: "MVP", status: "ACTIVE" },
  });

  const pendingUser = await prisma.user.create({
    data: {
      email: "proveedor-pendiente@hilo-connect.local",
      passwordHash: pendingHash,
      name: "Proveedor Pendiente",
      role: Role.PROVIDER,
      status: AccountStatus.PENDING,
      address: "Av. Universidad 500, Monterrey, NL",
    },
  });

  await prisma.supplierProfile.create({
    data: {
      userId: pendingUser.id,
      commercialName: "Telas del Norte (pendiente)",
      legalName: "Telas del Norte S.A. de C.V.",
      rfc: "TNO020202BBB",
      fiscalAddress: "Av. Universidad 500, Monterrey, NL",
      status: SupplierStatus.PENDING,
      termsAcceptedAt: new Date(),
    },
  });

  const customer = await prisma.user.create({
    data: {
      email: "cliente@hilo-connect.local",
      passwordHash: customerHash,
      name: "Cliente Demo",
      role: Role.CUSTOMER,
      status: AccountStatus.ACTIVE,
      phone: "55 9876 5432",
      address: "Calle Reforma 100, Centro, CDMX",
    },
  });

  await prisma.termsAcceptance.create({
    data: { userId: customer.id, termsId: terms.id },
  });

  const branchSeeds = [
    {
      name: "Sucursal CDMX Centro",
      address: "Av. Insurgentes Sur 1234, Col. Del Valle",
      city: "Ciudad de México",
      state: "CDMX",
      zip: "03100",
      lat: 19.385,
      lng: -99.162,
      phone: "55 1234 5678",
      hours: "Lun–Sáb 9:00–19:00",
    },
    {
      name: "Sucursal Puebla",
      address: "Blvd. 5 de Mayo 1200, Centro",
      city: "Puebla",
      state: "Puebla",
      zip: "72000",
      lat: 19.041,
      lng: -98.206,
      phone: "222 567 8901",
      hours: "Lun–Sáb 9:00–18:30",
    },
    {
      name: "Sucursal Guadalajara",
      address: "Av. López Mateos 2500, Providencia",
      city: "Guadalajara",
      state: "Jalisco",
      zip: "44630",
      lat: 20.675,
      lng: -103.387,
      phone: "33 1234 5678",
      hours: "Lun–Vie 9:00–19:00",
    },
  ];

  const branches = [];
  for (const b of branchSeeds) {
    branches.push(
      await prisma.branch.create({
        data: {
          id: `seed-${slugify(b.name)}`,
          supplierId: supplier.id,
          active: true,
          ...b,
        },
      })
    );
  }

  const productSeeds: ProductSeed[] = [
    ...makeProductSeeds("hilos", UnitOfSale.PIECES, "Hilo para costura, bordado o confeccion con buena resistencia y acabado uniforme.", [
      ["Hilo de poliester 40/2", "Blanco", "Poliester", 8500, 120],
      ["Hilo de algodon mercerizado 30/3", "Crudo", "Algodon", 9200, 95],
      ["Hilo nylon alta resistencia", "Negro", "Nylon", 11000, 80],
      ["Hilo torzal para mezclilla", "Azul marino", "Poliester torzal", 9800, 70],
      ["Hilo invisible transparente", "Transparente", "Nylon monofilamento", 7600, 110],
      ["Hilo elastico para fruncido", "Blanco", "Elastano", 6900, 130],
      ["Hilo para bordar rayon brillo", "Rosa mexicano", "Rayon", 12500, 65],
      ["Hilo metalico decorativo oro", "Dorado", "Metalico", 14200, 55],
      ["Hilo overlock industrial", "Gris", "Poliester texturizado", 11800, 90],
      ["Hilo encerado para piel", "Cafe", "Poliester encerado", 9900, 85],
    ]),
    ...makeProductSeeds("carretes-y-bobinas", UnitOfSale.PIECES, "Presentacion para maquina domestica o industrial, lista para produccion continua.", [
      ["Carrete industrial 500g", "Natural", "Metal / poliester", 18900, 45],
      ["Bobina plastica maquina domestica", "Transparente", "Plastico", 2800, 240],
      ["Carrete metalico para recta", "Plateado", "Acero", 3900, 210],
      ["Cono hilo overlock 3000 yd", "Blanco", "Poliester", 13500, 100],
      ["Bobina prellenada negra paquete 25", "Negro", "Poliester", 7200, 140],
      ["Porta carrete vertical universal", "Negro", "Plastico", 5900, 80],
      ["Carrete madera decorativo grande", "Madera", "Madera", 8300, 60],
      ["Cono hilo bordado multicolor", "Multicolor", "Rayon", 15500, 70],
      ["Bobina metalica industrial paquete 50", "Plateado", "Acero", 11800, 110],
      ["Organizador de bobinas transparente", "Transparente", "Acrilico", 9600, 75],
    ]),
    ...makeProductSeeds("agujas", UnitOfSale.PIECES, "Agujas seleccionadas para diferentes telas, maquinas y acabados de costura.", [
      ["Agujas universales caja 100", "Plateado", "Acero", 4500, 200],
      ["Agujas punta bola para tejido", "Plateado", "Acero", 5200, 170],
      ["Agujas jeans numero 16", "Plateado", "Acero reforzado", 5600, 160],
      ["Agujas cuero punta lanza", "Plateado", "Acero templado", 6900, 130],
      ["Agujas overlock industrial", "Plateado", "Acero", 7400, 120],
      ["Agujas bordado maquina", "Dorado", "Acero niquelado", 6400, 145],
      ["Agujas gemelas 4 mm", "Plateado", "Acero", 8800, 90],
      ["Agujas mano surtidas paquete 50", "Plateado", "Acero", 3600, 220],
      ["Aguja colchonera curva", "Plateado", "Acero", 4100, 150],
      ["Enhebrador con agujas finas", "Surtido", "Acero / plastico", 3300, 180],
    ]),
    ...makeProductSeeds("accesorios-de-costura", UnitOfSale.PIECES, "Accesorio practico para taller, ajustes, patronaje y armado de prendas.", [
      ["Kit accesorios costura", "Surtido", "Mixto", 12900, 80],
      ["Alfileres cabeza de color caja 500", "Multicolor", "Acero / plastico", 6500, 160],
      ["Dedal metalico ajustable", "Plateado", "Metal", 2900, 180],
      ["Cinta metrica sastre 150 cm", "Amarillo", "Fibra flexible", 3500, 210],
      ["Marcador de tela borrable", "Azul", "Tinta textil", 4200, 130],
      ["Descosedor ergonomico", "Rosa", "Acero / plastico", 3900, 170],
      ["Greda sastre triangular", "Blanco", "Greda", 2500, 250],
      ["Pinzas clips para costura paquete 50", "Multicolor", "Plastico", 7800, 120],
      ["Regla curva francesa", "Transparente", "Acrilico", 8900, 75],
      ["Caja organizadora costura 3 niveles", "Transparente", "Plastico", 16900, 45],
    ]),
    ...makeProductSeeds("cierres-y-deslizadores", UnitOfSale.PIECES, "Cierre y deslizador para prendas, bolsas, chamarras y accesorios textiles.", [
      ["Cierre nylon 50 cm negro", "Negro", "Nylon", 3200, 300],
      ["Cierre metalico 60 cm dorado", "Dorado", "Metal", 5800, 180],
      ["Cierre invisible 40 cm blanco", "Blanco", "Nylon invisible", 3600, 260],
      ["Cierre separable chamarra 70 cm", "Negro", "Nylon reforzado", 6900, 150],
      ["Deslizador metalico numero 5", "Plateado", "Metal", 1900, 400],
      ["Deslizador nylon numero 3", "Negro", "Nylon", 1600, 450],
      ["Cierre continuo por metro", "Azul marino", "Nylon", 2400, 350],
      ["Cierre impermeable para mochila", "Gris", "TPU / nylon", 7900, 110],
      ["Tope superior cierre paquete 100", "Plateado", "Metal", 3300, 220],
      ["Cierre decorativo cobre 45 cm", "Cobre", "Metal", 6100, 130],
    ]),
    ...makeProductSeeds("cintas-y-elasticos", UnitOfSale.METERS, "Material por metro para acabados, pretinas, refuerzos, decoracion y ajuste.", [
      ["Cinta elastica 25mm", "Negro", "Elastano", 1500, 500],
      ["Elastico suave 10 mm", "Blanco", "Poliester / elastano", 900, 650],
      ["Cinta bies algodon 18 mm", "Rojo", "Algodon", 1200, 420],
      ["Cinta satin 12 mm", "Dorado", "Satin", 800, 700],
      ["Velcro cosible 20 mm", "Negro", "Nylon", 1800, 380],
      ["Cinta mochila 30 mm", "Negro", "Polipropileno", 2200, 300],
      ["Liston organza 25 mm", "Rosa", "Organza", 1100, 460],
      ["Cinta reflectiva 50 mm", "Gris", "Reflectivo", 2600, 240],
      ["Elastico trenzado 6 mm", "Blanco", "Elastano", 700, 720],
      ["Cordon algodon 5 mm", "Crudo", "Algodon", 1400, 390],
    ]),
    ...makeProductSeeds("herramientas", UnitOfSale.PIECES, "Herramienta para corte, medicion, mantenimiento y trabajo de confeccion.", [
      ["Tijeras profesionales 9 pulgadas", "Acero", "Acero inoxidable", 24900, 35],
      ["Cortador rotativo 45 mm", "Rosa", "Acero / plastico", 18900, 55],
      ["Base de corte A3", "Verde", "PVC autocicatrizante", 22900, 40],
      ["Regla patchwork 15x60 cm", "Transparente", "Acrilico", 15900, 65],
      ["Pinza aplicadora broches", "Negro", "Metal / plastico", 17900, 50],
      ["Plancha mini para costura", "Blanco", "Ceramica / plastico", 32900, 28],
      ["Aceite maquina de coser 120 ml", "Transparente", "Aceite mineral", 4900, 140],
      ["Cepillo limpieza maquina", "Azul", "Nylon / plastico", 2900, 180],
      ["Prensatelas cierre invisible", "Plateado", "Metal", 7600, 100],
      ["Calibrador dobladillo metalico", "Plateado", "Acero", 6800, 120],
    ]),
  ];

  const legacySlugOverrides = new Map([
    ["Hilo de poliester 40/2", "hilo-poliester-40-2"],
    ["Agujas universales caja 100", "agujas-universales-100"],
    ["Cierre nylon 50 cm negro", "cierre-nylon-50-negro"],
    ["Tijeras profesionales 9 pulgadas", "tijeras-profesionales-9"],
  ]);
  for (const product of productSeeds) {
    product.slug = legacySlugOverrides.get(product.name) ?? product.slug;
  }

  const createdProducts: { id: string; slug: string; priceCents: number }[] = [];

  for (const p of productSeeds) {
    const cat = categoryBySlug[p.categorySlug];
    if (!cat) throw new Error(`Missing category ${p.categorySlug}`);

    const product = await prisma.product.create({
      data: {
        supplierId: supplier.id,
        categoryId: cat.id,
        name: p.name,
        slug: p.slug,
        description: p.description,
        unit: p.unit,
        color: p.color,
        materialType: p.materialType,
        active: true,
        images: {
          create: {
            url: productImageUrl(p.categorySlug),
            alt: p.name,
            sortOrder: 0,
          },
        },
      },
    });

    createdProducts.push({
      id: product.id,
      slug: product.slug,
      priceCents: p.priceCents,
    });

    for (const branch of branches) {
      const priceBump = branch.city === "Puebla" ? 500 : 0;
      await prisma.inventory.create({
        data: {
          productId: product.id,
          branchId: branch.id,
          priceCents: p.priceCents + priceBump,
          stock: Math.max(10, Math.floor(p.stock / branches.length)),
        },
      });
    }
  }

  const commissionRate = 0.1;

  const sampleOrders: {
    orderRef: string;
    daysAgo: number;
    branchIndex: number;
    lines: { productSlug: string; qty: number }[];
    customerUserId?: string;
  }[] = [
    {
      orderRef: "HC-SEED-001",
      daysAgo: 75,
      branchIndex: 0,
      lines: [
        { productSlug: "hilo-poliester-40-2", qty: 3 },
        { productSlug: "agujas-universales-100", qty: 2 },
      ],
    },
    {
      orderRef: "HC-SEED-002",
      daysAgo: 45,
      branchIndex: 1,
      customerUserId: customer.id,
      lines: [
        { productSlug: "hilo-poliester-40-2", qty: 5 },
        { productSlug: "cinta-elastica-25mm", qty: 10 },
      ],
    },
    {
      orderRef: "HC-SEED-003",
      daysAgo: 20,
      branchIndex: 0,
      customerUserId: customer.id,
      lines: [{ productSlug: "kit-accesorios-costura", qty: 1 }],
    },
    {
      orderRef: "HC-SEED-004",
      daysAgo: 8,
      branchIndex: 2,
      lines: [
        { productSlug: "tijeras-profesionales-9", qty: 1 },
        { productSlug: "cierre-nylon-50-negro", qty: 15 },
      ],
    },
    {
      orderRef: "HC-SEED-005",
      daysAgo: 2,
      branchIndex: 0,
      customerUserId: customer.id,
      lines: [
        { productSlug: "carrete-industrial-500g", qty: 2 },
        { productSlug: "hilo-poliester-40-2", qty: 4 },
      ],
    },
  ];

  for (const order of sampleOrders) {
    const branch = branches[order.branchIndex];
    let totalCents = 0;
    const itemsData = order.lines.map((line) => {
      const prod = createdProducts.find((p) => p.slug === line.productSlug);
      if (!prod) throw new Error(`Product ${line.productSlug} not found`);
      const lineTotal = prod.priceCents * line.qty;
      totalCents += lineTotal;
      return {
        productId: prod.id,
        quantity: line.qty,
        unitPriceCents: prod.priceCents,
        lineTotalCents: lineTotal,
      };
    });

    const costOfSaleCents = Math.round(totalCents * 0.8);
    const utilityCents = Math.max(0, totalCents - costOfSaleCents);
    const commissionCents = Math.round(utilityCents * commissionRate);
    const supplierNetCents = totalCents - commissionCents;
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - order.daysAgo);

    await prisma.simSale.create({
      data: {
        supplierId: supplier.id,
        branchId: branch.id,
        orderRef: order.orderRef,
        customerEmail: order.customerUserId
          ? customer.email
          : "invitado@demo.local",
        customerName: order.customerUserId ? customer.name : "Invitado",
        customerUserId: order.customerUserId,
        totalCents,
        commissionRate,
        commissionCents,
        supplierNetCents,
        createdAt,
        items: { create: itemsData },
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: "SEED_COMPLETED",
      entity: "System",
      metadata: {
        products: createdProducts.length,
        branches: branches.length,
        sampleOrders: sampleOrders.length,
      },
    },
  });

  console.log("Seed completed.");
  console.log("");
  console.log("Cuentas demo:");
  console.log("  Admin:     admin@hilo-connect.local / Admin1234!");
  console.log("  Proveedor: proveedor@hilo-connect.local / Proveedor1234!");
  console.log("  Cliente:   cliente@hilo-connect.local / Cliente1234!");
  console.log(
    "  Pendiente: proveedor-pendiente@hilo-connect.local / Pendiente1234! (aprobar en /admin)"
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
