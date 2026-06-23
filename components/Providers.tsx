"use client";

import { CartProvider } from "@/context/CartContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { AuthProvider } from "@/context/AuthContext";
import { ApiStatusHint } from "@/components/ApiStatusHint";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <CartProvider>
        <FavoritesProvider>
          <div className="mx-auto max-w-7xl w-full px-4 pt-2">
            <ApiStatusHint />
          </div>
          {children}
        </FavoritesProvider>
      </CartProvider>
    </AuthProvider>
  );
}
