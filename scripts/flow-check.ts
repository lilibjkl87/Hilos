type LoginResponse = {
  token: string;
  user: {
    email: string;
    role: "ADMIN" | "PROVIDER" | "CUSTOMER";
    supplierStatus?: string | null;
  };
};

type ProductRow = {
  id: string;
  name: string;
};

type OrderRow = {
  orderRef: string;
  status: string;
  totalCents: number;
  deliveryMethod?: string | null;
  shippingAddress?: unknown;
};

const API_BASE = process.env.FLOW_API_BASE ?? "http://127.0.0.1:4000/api";

const credentials = {
  admin: {
    email: "admin@hilo-connect.local",
    password: "Admin1234!",
    role: "ADMIN",
  },
  provider: {
    email: "proveedor@hilo-connect.local",
    password: "Proveedor1234!",
    role: "PROVIDER",
  },
  customer: {
    email: "cliente@hilo-connect.local",
    password: "Cliente1234!",
    role: "CUSTOMER",
  },
} as const;

async function api<T>(
  path: string,
  init: RequestInit & { token?: string } = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  if (init.token) headers.set("Authorization", `Bearer ${init.token}`);

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const message =
      typeof body?.error === "string" ? body.error : `HTTP ${res.status}`;
    throw new Error(`${path}: ${message}`);
  }
  return body as T;
}

async function login(
  account: keyof typeof credentials
): Promise<LoginResponse> {
  const data = await api<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials[account]),
  });
  if (data.user.role !== credentials[account].role) {
    throw new Error(
      `${account}: rol incorrecto, esperaba ${credentials[account].role} y recibio ${data.user.role}`
    );
  }
  return data;
}

async function main() {
  console.log("== Hilo-Connect flow check ==");
  const health = await api<{ ok: boolean; database: boolean }>("/health");
  if (!health.ok || !health.database) {
    throw new Error("API o base de datos no saludable");
  }
  console.log("OK salud API/DB");

  const admin = await login("admin");
  const provider = await login("provider");
  const customer = await login("customer");
  console.log("OK login admin/proveedor/cliente");

  await api("/admin/dashboard", { token: admin.token });
  await api("/admin/suppliers", { token: admin.token });
  console.log("OK panel admin");

  await api("/provider/me", { token: provider.token });
  const providerProducts = await api<ProductRow[]>("/provider/products", {
    token: provider.token,
  });
  if (providerProducts.length < 1) throw new Error("Proveedor sin productos");
  console.log(`OK panel proveedor (${providerProducts.length} productos)`);

  const products = await api<ProductRow[]>("/catalog/products");
  if (products.length < 70) {
    throw new Error(`Catalogo incompleto: ${products.length} productos`);
  }
  console.log(`OK catalogo (${products.length} productos)`);

  const before = await api<OrderRow[]>("/customer/orders", {
    token: customer.token,
  });
  const checkout = await api<{ orderId: string; totalCents: number }>(
    "/catalog/checkout",
    {
      method: "POST",
      token: customer.token,
      body: JSON.stringify({
        customerName: "Cliente Demo",
        paymentMethod: "tarjeta",
        paymentDetails: { holder: "Cliente Demo", last4: "4242" },
        items: [{ productId: products[0].id, quantity: 1 }],
      }),
    }
  );
  if (!checkout.orderId || checkout.totalCents <= 0) {
    throw new Error("Checkout no genero pedido valido");
  }

  const after = await api<OrderRow[]>("/customer/orders", {
    token: customer.token,
  });
  if (after.length <= before.length) {
    throw new Error("El pedido no aparecio en la cuenta del cliente");
  }
  if (after[0].orderRef !== checkout.orderId || after[0].status !== "PAID") {
    throw new Error("El ultimo pedido no coincide con checkout pagado");
  }
  console.log(`OK checkout y pedidos (${checkout.orderId})`);

  await api(`/customer/orders/${checkout.orderId}/fulfillment`, {
    method: "PUT",
    token: customer.token,
    body: JSON.stringify({
      deliveryMethod: "domicilio",
      shippingAddress: {
        street: "Calle Prueba 123",
        city: "CDMX",
        zip: "01000",
        phone: "5512345678",
      },
    }),
  });

  const delivered = await api<OrderRow[]>("/customer/orders", {
    token: customer.token,
  });
  if (delivered[0].deliveryMethod !== "HOME_DELIVERY") {
    throw new Error("No se guardo la entrega despues del pago");
  }
  console.log("OK entrega posterior al pago");

  try {
    await api<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "proveedor-pendiente@hilo-connect.local",
        password: "Pendiente1234!",
      }),
    });
    console.warn(
      "AVISO: proveedor-pendiente puede entrar. Si debe salir pendiente, ejecuta npm run db:seed."
    );
  } catch {
    console.log("OK proveedor pendiente bloqueado");
  }

  console.log("Flujo completo OK");
}

main().catch((error) => {
  console.error("FLOW FAIL:", error instanceof Error ? error.message : error);
  process.exit(1);
});
