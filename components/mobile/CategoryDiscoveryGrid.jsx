"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default function CategoryDiscoveryGrid({
  sectionTitle = "Grocery & Kitchen",
  subtitle = "Daily essentials delivered in minutes",
  badge = "Express Delivery",
  badgeColor = "text-[#0a6c3d] bg-emerald-50 border-emerald-200",
  categories = [],
}) {
  if (!categories || categories.length === 0) return null;

  // Curated fallback pastel colors for rich Blinkit-style category cards
  const pastelColors = [
    "#ecfdf5", // fresh mint
    "#fef3c7", // buttercup warm
    "#eff6ff", // soft sky blue
    "#fff7ed", // sunny peach
    "#fce7f3", // soft rose
    "#f3e8ff", // lavender
    "#f0fdf4", // pale emerald
    "#fae8ff", // lilac
  ];

  return (
    <section className="px-3 pt-3 pb-2 lg:hidden font-sans">
      {/* Section Header */}
      <div className="flex items-end justify-between mb-2.5">
        <div>
          {badge && (
            <span
              className={`inline-block text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full mb-1 border shadow-2xs ${badgeColor}`}
            >
              {badge}
            </span>
          )}
          <h2 className="text-[17px] font-black text-gray-900 tracking-tight leading-tight">
            {sectionTitle}
          </h2>
          {subtitle && (
            <p className="text-[11px] text-gray-500 font-medium leading-tight mt-0.5">
              {subtitle}
            </p>
          )}
        </div>

        <Link
          href={"/shop?category="+encodeURIComponent(sectionTitle)}
          className="flex items-center text-xs font-bold text-[#0a6c3d] hover:text-[#085531] shrink-0 active:opacity-75 transition-opacity"
        >
          <span>See All</span>
          <ChevronRight size={14} />
        </Link>
      </div>

      {/* 4-Column Quick-Commerce Grid */}
      <div className="grid grid-cols-4 gap-2">
        {categories.map((cat, idx) => {
          const bg = cat.bgColor || pastelColors[idx % pastelColors.length];
          const targetUrl = `/shop?category=${encodeURIComponent(cat.slug || cat.name)}`;

          return (
            <Link
              key={cat.id || idx}
              href={targetUrl}
              prefetch
              className="group flex flex-col items-center active:scale-95 transition-transform duration-150"
            >
              {/* Image Container with Vibrant Pastel Background */}
              <div
                className="w-full aspect-square rounded-2xl flex items-center justify-center p-2 relative overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,0.04)] border border-black/5"
                style={{ backgroundColor: bg }}
              >
                <img
                  src={cat.image || "/placeholder.svg"}
                  alt={cat.name}
                  loading="lazy"
                  className="w-full h-full object-contain drop-shadow-sm group-hover:scale-110 transition-transform duration-200"
                />
              </div>

              {/* Category Name */}
              <span className="text-[11px] font-extrabold text-gray-800 text-center line-clamp-2 leading-tight mt-1.5 px-0.5 group-hover:text-[#0a6c3d] transition-colors">
                {cat.name}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
