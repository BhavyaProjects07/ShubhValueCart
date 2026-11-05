"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Gift, Flame, Zap } from "lucide-react";

/**
 * MidPromoBanners
 * Inspired by Blinkit's mid-feed split promotional promo cards (Screenshot 4).
 * Striking, high-contrast, colorful horizontal banners with floating call-to-actions.
 */
export default function MidPromoBanners() {
  const promos = [
    {
      id: "munchies-combo",
      tag: "COMBO OF THE DAY",
      tagColor: "bg-amber-400 text-amber-950",
      headline: "Buy Any 2 Big Munchies",
      subline: "Get a FREE Chilled Drink!",
      bgGradient: "from-[#18181b] via-[#27272a] to-[#3f3f46]",
      accentBorder: "border-amber-500/30",
      btnText: "Shop now",
      btnColor: "bg-white text-black hover:bg-amber-300",
      image: "https://ik.imagekit.io/rsjsqdge7/products/1_cJ7hliCXX.webp",
      link: "/shop?category=snacks-drinks",
    },
    {
      id: "mega-festive-saver",
      tag: "MEGA FESTIVE SALE",
      tagColor: "bg-yellow-300 text-yellow-950 font-black",
      headline: "Big Festive, Bigger Savings!",
      subline: "Flat 40% OFF Daily Groceries",
      bgGradient: "from-[#3b0764] via-[#581c87] to-[#7e22ce]",
      accentBorder: "border-purple-400/40",
      btnText: "Grab Deal",
      btnColor: "bg-white text-purple-950 hover:bg-yellow-300",
      image: "https://ik.imagekit.io/rsjsqdge7/products/1_zTolfJ1mR.webp",
      link: "/shop?category=grocery-kitchen",
    },
  ];

  return (
    <section className="px-3 py-3 lg:hidden font-sans">
      <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-3 px-3 pb-1">
        {promos.map((item) => (
          <div
            key={item.id}
            className={`relative shrink-0 w-[270px] sm:w-[300px] h-[145px] rounded-2xl bg-gradient-to-r ${item.bgGradient} p-4 flex flex-col justify-between overflow-hidden shadow-lg border ${item.accentBorder}`}
          >
            {/* Subtle light orb in background */}
            <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10 blur-xl pointer-events-none" />

            {/* Top row: Tag */}
            <div className="relative z-10 flex items-center justify-between">
              <span
                className={`text-[8.5px] uppercase tracking-wider font-black px-2 py-0.5 rounded-full shadow-xs ${item.tagColor}`}
              >
                {item.tag}
              </span>
            </div>

            {/* Middle row: Text + Product Image */}
            <div className="relative z-10 flex items-center justify-between gap-2 mt-1">
              <div className="flex-1 pr-2">
                <h3 className="text-white text-[13.5px] font-black leading-tight drop-shadow-sm">
                  {item.headline}
                </h3>
                <p className="text-white/80 text-[11px] font-medium leading-tight mt-0.5 drop-shadow-2xs">
                  {item.subline}
                </p>
              </div>

              {/* Product preview orb */}
              <div className="shrink-0 w-16 h-16 rounded-xl bg-white/10 backdrop-blur-xs p-1 flex items-center justify-center border border-white/20 shadow-sm">
                <img
                  src={item.image}
                  alt={item.headline}
                  loading="lazy"
                  className="w-full h-full object-contain drop-shadow-md"
                />
              </div>
            </div>

            {/* Bottom Row: CTA Button */}
            <div className="relative z-10 pt-1">
              <Link
                href={item.link}
                prefetch
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-black tracking-wide shadow-sm transition-all active:scale-95 ${item.btnColor}`}
              >
                <span>{item.btnText}</span>
                <ArrowRight size={12} strokeWidth={2.5} />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

