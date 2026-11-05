"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Sparkles, Tag } from "lucide-react";

/**
 * FestiveBannerStrip
 * Inspired by Blinkit's promotional strip (Screenshot 3):
 * "Diwali Special: Buy any 2 Decorative Diya Sets at just ₹119 >"
 */
export default function FestiveBannerStrip({
  badge = "Special Festive Offer",
  title = "Buy any 2 Gift Sets or Daily Staples at Flat ₹199",
  link = "/shop?filter=deals",
  bgGradient = "from-[#7f1d1d] via-[#991b1b] to-[#b45309]",
}) {
  return (
    <div className="px-3 py-2 lg:hidden font-sans">
      <Link
        href={link}
        prefetch
        className={`relative flex items-center justify-between gap-3 p-3 rounded-2xl bg-gradient-to-r ${bgGradient} text-white shadow-md border border-amber-400/30 overflow-hidden active:scale-[0.98] transition-transform duration-150 group`}
      >
        {/* Shimmer light effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none" />

        {/* Left Glowing Icon */}
        <div className="relative shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-amber-950 shadow-inner">
          <Sparkles size={20} className="animate-pulse" />
        </div>

        {/* Middle text */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[9.5px] font-black uppercase tracking-wider text-amber-300 bg-black/20 px-1.5 py-0.5 rounded-sm">
              {badge}
            </span>
          </div>
          <p className="text-[12.5px] font-extrabold text-white leading-tight mt-0.5 truncate">
            {title}
          </p>
        </div>

        {/* Right Arrow */}
        <div className="shrink-0 w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-white group-hover:bg-white group-hover:text-amber-900 transition-colors">
          <ChevronRight size={16} strokeWidth={2.5} />
        </div>
      </Link>
    </div>
  );
}

