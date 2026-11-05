"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Sparkles } from "lucide-react";
import ProductCard from "@/components/ProductCard";

export default function ProductCollectionSection({
  title = "Best Sellers",
  subtitle = "Popular in your neighborhood",
  badge = "Hot Picks",
  badgeColor = "text-amber-900 bg-amber-300 border-amber-400",
  bgGradient = "from-amber-100/60 via-orange-50/30 to-white",
  products = [],
  viewAllLink = "/shop",
  onAddProduct,
}) {
  if (!products || products.length === 0) return null;

  return (
    <section className={`py-3.5 px-3 lg:hidden bg-gradient-to-b ${bgGradient} border-y border-black/5 my-2.5 font-sans`}>
      {/* Header */}
      <div className="flex items-end justify-between mb-2.5">
        <div>
          {badge && (
            <span className={`inline-block text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border mb-1 shadow-2xs ${badgeColor}`}>
              {badge}
            </span>
          )}
          <h2 className="text-[17px] font-black text-gray-900 tracking-tight leading-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-[11px] text-gray-600 font-medium leading-tight mt-0.5">
              {subtitle}
            </p>
          )}
        </div>

        <Link
          href={viewAllLink}
          className="flex items-center text-xs font-bold text-[#0a6c3d] hover:text-[#085531] shrink-0 active:opacity-75 transition-opacity"
        >
          <span>View All</span>
          <ChevronRight size={14} />
        </Link>
      </div>

      {/* Horizontal Product Scroller */}
      <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1 -mx-3 px-3">
        {products.map((product) => (
          <div
            key={product.id}
            className="w-[128px] sm:w-[138px] shrink-0 bg-white rounded-xl shadow-xs border border-gray-200/70 p-1.5"
          >
            <ProductCard product={product} onAdd={onAddProduct} />
          </div>
        ))}
      </div>
    </section>
  );
}
