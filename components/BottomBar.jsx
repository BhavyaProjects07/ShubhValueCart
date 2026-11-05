"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import {
  Home,
  Grid2x2,
  ShoppingCart,
  ShoppingBag,
  User,
} from "lucide-react";

export default function BottomBar() {
  const pathname = usePathname();
  const cartCount = useSelector((state) => state?.cart?.total || 0);

  const items = [
    {
      name: "Home",
      href: "/",
      icon: Home,
    },
    {
      name: "Categories",
      href: "/shop",
      icon: Grid2x2,
    },
    {
      name: "Cart",
      href: "/cart",
      icon: ShoppingCart,
      isCart: true,
    },
    {
      name: "Orders",
      href: "/orders",
      icon: ShoppingBag,
    },
    {
      name: "Account",
      href: "/profile",
      icon: User,
    },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 block lg:hidden font-sans">
      <div className="border-t border-gray-200/80 bg-white/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        <div className="grid h-14 grid-cols-5 items-center px-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.name}
                href={item.href}
                className="flex flex-col items-center justify-center py-1 transition-all active:scale-90 relative"
              >
                <div className="relative">
                  <Icon
                    className={`h-5 w-5 transition-colors ${
                      active ? "text-[#0a6c3d]" : "text-gray-500"
                    }`}
                    strokeWidth={active ? 2.5 : 2}
                  />

                  {/* Cart Quantity Floating Badge */}
                  {item.isCart && cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#15803d] text-white text-[9px] font-black flex items-center justify-center ring-2 ring-white animate-scaleIn">
                      {cartCount}
                    </span>
                  )}
                </div>

                <span
                  className={`mt-0.5 text-[10px] tracking-tight transition-colors ${
                    active ? "font-extrabold text-[#0a6c3d]" : "font-medium text-gray-500"
                  }`}
                >
                  {item.name}
                </span>

                {/* Subtle active dot */}
                {active && (
                  <span className="w-1 h-1 rounded-full bg-[#0a6c3d] mt-0.5" />
                )}
              </Link>
            );
          })}
        </div>

        {/* Safe area padding for mobile notches / home indicators */}
        <div className="h-[env(safe-area-inset-bottom)] bg-white" />
      </div>
    </div>
  );
}
