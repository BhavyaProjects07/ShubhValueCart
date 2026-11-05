"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";

/**
 * FestiveSpecialsRow
 * Inspired by Blinkit's "Festive Specials" section (Screenshot 3).
 * Distinctive arched cards with colorful header badges ("Starting at ₹39", "Up to 65% OFF").
 */
export default function FestiveSpecialsRow() {
  const specials = [
    {
      id: "decor-specials",
      pill: "Starting at ₹39",
      pillBg: "bg-purple-600 text-white",
      title: "Festive Decor & Lights",
      bgGradient: "from-purple-50 to-pink-50",
      borderColor: "border-purple-200",
      image: "https://ik.imagekit.io/rsjsqdge7/products/1_zTolfJ1mR.webp",
      link: "/shop?category=pooja-items",
    },
    {
      id: "dryfruits-specials",
      pill: "Up to 65% OFF",
      pillBg: "bg-amber-500 text-white",
      title: "Dry Fruit Gift Boxes",
      bgGradient: "from-amber-50 to-orange-50",
      borderColor: "border-amber-200",
      image: "https://ik.imagekit.io/rsjsqdge7/s3.png",
      link: "/shop?category=grocery-kitchen",
    },
    {
      id: "pooja-specials",
      pill: "Starting at ₹19",
      pillBg: "bg-rose-500 text-white",
      title: "Daily Pooja Needs",
      bgGradient: "from-rose-50 to-red-50",
      borderColor: "border-rose-200",
      image: "https://ik.imagekit.io/rsjsqdge7/products/1_cJ7hliCXX.webp",
      link: "/shop?category=pooja-items",
    },
    {
      id: "sweets-specials",
      pill: "Flat 25% OFF",
      pillBg: "bg-emerald-600 text-white",
      title: "Sweets & Munchies",
      bgGradient: "from-emerald-50 to-teal-50",
      borderColor: "border-emerald-200",
      image: "https://ik.imagekit.io/rsjsqdge7/s2.png",
      link: "/shop?category=snacks-drinks",
    },
  ];

  return (
    <section className="px-3 pt-3 pb-2 lg:hidden font-sans">
      {/* Title */}
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-1.5">
          <span className="text-amber-500">✨</span>
          <h2 className="text-[16px] font-black tracking-tight text-gray-900 leading-none">
            Festive Specials & Gifting
          </h2>
        </div>
        <Link
          href="/shop"
          className="text-[11px] font-bold text-[#0a6c3d] flex items-center gap-0.5"
        >
          <span>All Deals</span>
          <ArrowRight size={12} />
        </Link>
      </div>

      {/* Cards Scroller */}
      <div className="grid grid-cols-2 gap-2.5">
        {specials.map((item) => (
          <Link
            key={item.id}
            href={item.link}
            prefetch
            className={`relative rounded-2xl p-2.5 flex flex-col justify-between bg-gradient-to-b ${item.bgGradient} border ${item.borderColor} shadow-xs active:scale-95 transition-transform duration-150 overflow-hidden`}
          >
            {/* Top Pill Badge */}
            <div className="self-start">
              <span
                className={`text-[9px] font-black px-2 py-0.5 rounded-full shadow-2xs ${item.pillBg}`}
              >
                {item.pill}
              </span>
            </div>

            {/* Center image container */}
            <div className="w-full h-20 flex items-center justify-center my-1">
              <img
                src={item.image}
                alt={item.title}
                loading="lazy"
                className="max-h-full max-w-full object-contain drop-shadow-sm hover:scale-105 transition-transform"
              />
            </div>

            {/* Title */}
            <div className="text-center pt-1 border-t border-black/5">
              <span className="text-[11.5px] font-extrabold text-gray-800 line-clamp-1">
                {item.title}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

