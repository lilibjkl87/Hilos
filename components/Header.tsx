"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ChevronDown,
  Heart,
  MapPin,
  Menu,
  Search,
  ShoppingCart,
  UserRound,
  X,
} from "lucide-react";
import { HeaderCategoriesMenu } from "@/components/HeaderCategories";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { Logo } from "./Logo";

const navLinks = [
  { href: "/", label: "Inicio" },
  { href: "/nosotros", label: "Nosotros" },
  { href: "/blog", label: "Blog" },
  { href: "/contacto", label: "Contacto" },
];

export function Header() {
  const { itemCount } = useCart();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      <div className="mx-auto max-w-7xl px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <Logo />

          <nav className="hidden items-center gap-6 lg:flex">
            {navLinks.slice(0, 1).map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-gray-700 transition-colors hover:text-brand-magenta"
              >
                {link.label}
              </Link>
            ))}

            <div
              className="relative"
              onMouseEnter={() => setProductsOpen(true)}
              onMouseLeave={() => setProductsOpen(false)}
            >
              <Link
                href="/productos"
                className="flex items-center gap-1 text-sm font-medium text-gray-700 transition-colors hover:text-brand-magenta"
              >
                Productos
                <ChevronDown className="h-4 w-4" />
              </Link>
              {productsOpen && (
                <div className="absolute left-0 top-full mt-1 w-64 rounded-xl border border-gray-100 bg-white py-2 shadow-xl">
                  <HeaderCategoriesMenu />
                </div>
              )}
            </div>

            {navLinks.slice(1).map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-gray-700 transition-colors hover:text-brand-magenta"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2 md:gap-4">
            <Link
              href="/favoritos"
              className="hidden p-2 text-gray-600 transition-colors hover:text-brand-magenta sm:flex"
              aria-label="Favoritos"
            >
              <Heart className="h-5 w-5" />
            </Link>
            <Link
              href="/carrito"
              className="relative flex items-center gap-1.5 p-2 text-gray-700 transition-colors hover:text-brand-magenta"
            >
              <ShoppingCart className="h-5 w-5" />
              <span className="hidden text-sm font-medium md:inline">Carrito</span>
              {itemCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-magenta text-[10px] font-bold text-white">
                  {itemCount > 9 ? "9+" : itemCount}
                </span>
              )}
            </Link>

            {user ? (
              <div className="hidden items-center gap-2 md:flex">
                <div
                  className="relative"
                  onMouseEnter={() => setAccountOpen(true)}
                  onMouseLeave={() => setAccountOpen(false)}
                >
                  <Link
                    href="/cuenta"
                    className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-left text-gray-700 transition-colors hover:border-brand-magenta hover:text-brand-magenta"
                    aria-label="Abrir cuenta"
                    title="Cuenta"
                  >
                    <UserRound className="h-5 w-5" />
                    <span className="leading-tight">
                      <span className="block text-[11px] font-medium text-gray-500">
                        Hola, {user.name.split(" ")[0]}
                      </span>
                      <span className="flex items-center gap-1 text-sm font-bold">
                        {user.role === "ADMIN"
                          ? "Panel admin"
                          : user.role === "PROVIDER"
                            ? "Panel proveedor"
                            : "Cuenta y pedidos"}
                        <ChevronDown className="h-3.5 w-3.5" />
                      </span>
                    </span>
                  </Link>
                  {accountOpen && (
                    <div className="absolute right-0 top-full z-50 w-64 rounded-lg border border-gray-100 bg-white py-2 shadow-xl">
                      {user.role === "ADMIN" && (
                        <Link
                          href="/admin"
                          className="block px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-brand-magenta-soft hover:text-brand-magenta"
                        >
                          Panel administrador
                        </Link>
                      )}
                      {user.role === "CUSTOMER" && (
                        <>
                          <Link
                            href="/cuenta"
                            className="block px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-brand-magenta-soft hover:text-brand-magenta"
                          >
                            Mi perfil
                          </Link>
                          <Link
                            href="/cuenta/pedidos"
                            className="block px-4 py-2 text-sm text-gray-700 hover:bg-brand-magenta-soft hover:text-brand-magenta"
                          >
                            Mis pedidos
                          </Link>
                        </>
                      )}
                      {user.role === "PROVIDER" && (
                        <Link
                          href="/proveedor"
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-brand-magenta-soft hover:text-brand-magenta"
                        >
                          Panel proveedor
                        </Link>
                      )}
                      <div className="my-2 border-t" />
                      <button
                        type="button"
                        className="block w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                        onClick={() => {
                          setAccountOpen(false);
                          logout();
                        }}
                      >
                        Cerrar sesion
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                <Link
                  href="/cuenta"
                  className="hidden text-sm font-medium text-gray-700 hover:text-brand-magenta md:inline"
                >
                  Iniciar sesion
                </Link>
                <Link
                  href="/cuenta?registro=1"
                  className="hidden rounded-lg bg-brand-magenta px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-magenta-dark md:inline"
                >
                  Registrarse
                </Link>
              </>
            )}

            <button
              type="button"
              className="p-2 text-gray-700 lg:hidden"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Menu"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        <div className="mt-3 hidden items-center gap-2 md:flex">
          <div className="flex items-center gap-1 rounded-lg border bg-gray-50 px-3 py-2 text-sm text-gray-500">
            <MapPin className="h-4 w-4 text-brand-magenta" />
            <span>Mexico</span>
          </div>
          <form action="/productos" className="flex max-w-xl flex-1">
            <input
              type="search"
              name="q"
              placeholder="Que producto buscas?"
              className="flex-1 rounded-l-lg border border-r-0 border-gray-200 px-4 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-magenta/30"
            />
            <button
              type="submit"
              className="flex items-center gap-1 rounded-r-lg bg-brand-magenta px-4 py-2 text-sm font-semibold text-white hover:bg-brand-magenta-dark"
            >
              <Search className="h-4 w-4" />
              Buscar
            </button>
          </form>
        </div>
      </div>

      {mobileOpen && (
        <div className="space-y-3 border-t bg-white px-4 py-4 lg:hidden">
          <form action="/productos" className="flex">
            <input
              type="search"
              name="q"
              placeholder="Buscar productos..."
              className="flex-1 rounded-l-lg border px-3 py-2 text-sm text-gray-900"
            />
            <button
              type="submit"
              className="rounded-r-lg bg-brand-magenta px-3 text-sm text-white"
            >
              Buscar
            </button>
          </form>
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="block text-sm font-medium text-gray-700"
              onClick={() => setMobileOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <div className="border-t pt-2">
            <p className="mb-2 text-xs font-semibold uppercase text-gray-500">
              Categorias
            </p>
            <div className="max-h-48 overflow-y-auto rounded-lg border">
              <HeaderCategoriesMenu onNavigate={() => setMobileOpen(false)} />
            </div>
          </div>
          {user ? (
            <div className="border-t pt-2">
              <div className="rounded-lg border bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Hola, {user.name}</p>
                <p className="font-bold text-brand-navy">
                  {user.role === "ADMIN"
                    ? "Panel administrador"
                    : user.role === "PROVIDER"
                      ? "Panel proveedor"
                      : "Cuenta y pedidos"}
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    className="rounded-lg border px-3 py-2 text-sm"
                    onClick={() => setMobileOpen(false)}
                  >
                    Panel administrador
                  </Link>
                )}
                {user.role === "CUSTOMER" && (
                  <>
                    <Link
                      href="/cuenta"
                      className="rounded-lg border px-3 py-2 text-sm"
                      onClick={() => setMobileOpen(false)}
                    >
                      Mi perfil
                    </Link>
                    <Link
                      href="/cuenta/pedidos"
                      className="rounded-lg border px-3 py-2 text-sm"
                      onClick={() => setMobileOpen(false)}
                    >
                      Mis pedidos
                    </Link>
                  </>
                )}
                {user.role === "PROVIDER" && (
                  <Link
                    href="/proveedor"
                    className="rounded-lg border px-3 py-2 text-sm"
                    onClick={() => setMobileOpen(false)}
                  >
                    Proveedor
                  </Link>
                )}
                <button
                  type="button"
                  className="rounded-lg bg-gray-100 px-3 py-2 text-sm"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                >
                  Cerrar sesion
                </button>
              </div>
            </div>
          ) : (
            <Link
              href="/cuenta"
              className="block text-sm font-medium text-brand-magenta"
              onClick={() => setMobileOpen(false)}
            >
              Iniciar sesion / Registrarse
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
