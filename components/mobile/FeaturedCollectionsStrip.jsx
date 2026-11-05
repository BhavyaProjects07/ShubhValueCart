"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";

/**
 * FeaturedCollectionsStrip
 * Displays the 5 custom branded vertical banners (616x1024) in a smooth horizontal scroll.
 * Each banner links directly to its respective product catalogue category in /shop.
 */
export default function FeaturedCollectionsStrip() {
  const cards = [
    {
      id: "super-saver-grocery",
      title: "Super Saver Grocery",
      image: "/banners/featured/super-saver-grocery.jpg",
      link: "/shop?category=super-saver-grocery",
      alt: "Super Saver Grocery - Shubh Value Cart",
    },
    {
      id: "fresh-fruits-vegetables",
      title: "100% Fresh Fruits & Vegetables",
      image: "/banners/featured/fresh-fruits-vegetables.jpg",
      link: "/shop?category=fresh-fruits-vegetables",
      alt: "Fresh Fruits and Vegetables - Shubh Value Cart",
    },
    {
      id: "household-beauty",
      title: "Household & Beauty",
      image: "/banners/featured/household-beauty.jpg",
      link: "/shop?category=household-beauty",
      alt: "Household and Beauty Care - Shubh Value Cart",
    },
    {
      id: "munchies-snacks",
      title: "Munchies & Snacks",
      image: "/banners/featured/munchies-snacks.jpg",
      link: "/shop?category=munchies-snacks",
      alt: "Munchies, Snacks and Cold Drinks - Shubh Value Cart",
    },
    {
      id: "kids-toys-fashion",
      title: "Kids' Toys & Fashion Wear",
      image: "/banners/featured/kids-toys-fashion.jpg",
      link: "/shop?category=kids-toys-fashion",
      alt: "Kids Toys and Trendy Fashion Wear - Shubh Value Cart",
    },
  ];

  return (
    <section className="px-3 pt-3 pb-2 lg:hidden font-sans">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-amber-500 to-red-500 flex items-center justify-center text-white shadow-xs">
            <Sparkles size={13} />
          </div>
          <h2 className="text-[16px] font-black tracking-tight text-gray-900 leading-none">
            Featured this week
          </h2>
        </div>
        <Link
          href="/shop"
          className="text-[11px] font-bold text-[#0a6c3d] hover:text-[#085531] flex items-center gap-0.5 active:opacity-75"
        >
          <span>See all</span>
          <ArrowRight size={12} />
        </Link>
      </div>

      {/* Horizontal Scroller with 5 Vertical 9:16 Story Cards */}
      <div className="flex gap-2.5 overflow-x-auto no-scrollbar -mx-3 px-3 pb-1">
        {cards.map((card) => (
          <Link
            key={card.id}
            href={card.link}
            prefetch
            aria-label={card.title}
            className="relative shrink-0 w-[138px] sm:w-[150px] aspect-[616/1024] rounded-2xl overflow-hidden shadow-md border border-gray-100/80 active:scale-95 transition-all duration-200 group bg-gray-50 hover:shadow-lg"
          >
            {/* Pure banner artwork rendered crisp and edge-to-edge */}
            <img
              src={card.image}
              alt={card.alt}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
