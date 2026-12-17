"use client";

import React, { useRef } from "react";
import Link from "next/link";
import CategoryPhoto from "./CategoryPhoto";
import {
  Sparkles,
  ShoppingBag,
  Cookie,
  Heart,
  Home,
  Baby,
  Gift,
  Shirt,
  Flame,
} from "lucide-react";

const ICON_MAP = {
  all: Sparkles,
  "grocery-kitchen": ShoppingBag,
  groceries: ShoppingBag,
  "snacks-drinks": Cookie,
  snacks: Cookie,
  "beauty-personal-care": Heart,
  "personal-care": Heart,
  "household-lifestyle": Home,
  household: Home,
  "baby-care": Baby,
  toys: Gift,
  fashion: Shirt,
};

export default function CategoryScrollNav({
  categories,
  activeCategory = "all",
  onSelectCategory,
}) {
  const scrollRef = useRef(null);

  const defaultTabs = [
    { id: "all", name: "All", slug: "all", icon: Sparkles },
    { id: "grocery", name: "Grocery", slug: "groceries", icon: ShoppingBag },
    { id: "snacks", name: "Snacks", slug: "snacks", icon: Cookie },
    { id: "beauty", name: "Beauty", slug: "personal-care", icon: Heart },
    { id: "household", name: "Household", slug: "household", icon: Home },
    { id: "baby", name: "Baby Care", slug: "baby-care", icon: Baby },
    { id: "toys", name: "Toys", slug: "toys", icon: Gift },
    { id: "fashion", name: "Fashion", slug: "fashion", icon: Shirt },
  ];

  const tabsToDisplay = Array.isArray(categories) ? [
    { id: "all", name: "All", slug: "all", icon: Sparkles },
    ...categories.map((c) => ({
      id: c.id || c.slug,
      name: c.name.split("&")[0].trim(),
      slug: c.slug,
      icon: ICON_MAP[c.slug] || ShoppingBag,
      image: c.image,
    }))
  ] : defaultTabs;

  return (
    <nav
      aria-label="Mobile Category Navigation"
      className="bg-white border-b border-gray-100 z-20 shadow-[0_2px_8px_rgba(0,0,0,0.02)] lg:hidden"
    >
      <div
        ref={scrollRef}
        className="flex items-center gap-2 px-3 py-2 overflow-x-auto no-scrollbar scroll-smooth"
      >
        {tabsToDisplay.map((tab) => {
          const isActive = activeCategory === tab.slug;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              onClick={() => onSelectCategory?.(tab.slug)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                isActive
                  ? "bg-[#0a6c3d] text-white shadow-sm"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {Array.isArray(categories) && tab.slug !== "all" ? (
                <CategoryPhoto
                  category={tab}
                  className="w-4 h-4 rounded-full object-cover shrink-0"
                />
              ) : Icon ? (
                <Icon size={13} className={isActive ? "text-white" : "text-[#0a6c3d]"} />
              ) : null}
              <span>{tab.name}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

