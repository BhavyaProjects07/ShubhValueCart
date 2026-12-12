"use client";

import React from "react";
import Link from "next/link";

const categories = [
  {
    name: "Dry Fruits",
    search: "DRY FRUITS",
    image: "/categories/dry-fruits.webp",
    badge: "Best Seller"
  },
  {
    name: "Snacks",
    search: "SNACKS",
    image: "/categories/snacks.webp",
    badge: "Best Seller"
  },
  {
    name: "Hair Care",
    search: "HAIR CARE",
    image: "/categories/hair-care.webp"
  },
  {
    name: "Body Care",
    search: "BODY CARE",
    image: "/categories/body-care.webp"
  },
  {
    name: "Masalas",
    search: "MASALAS",
    image: "/categories/masalas.webp",
    badge: "Must Have"
  },
  {
    name: "Cleaning Items",
    search: "CLEANING ITEMS",
    image: "/categories/cleaning.webp"
  },
  {
    name: "Biscuits",
    search: "BISCUITS",
    image: "/categories/biscuits.webp"
  },
  {
    name: "Face Care",
    search: "FACE CARE",
    image: "/categories/face-care.webp",
    badge: "New"
  },
  {
    name: "Grain",
    search: "GRAIN",
    image: "/categories/grain.webp"
  },
  {
    name: "Chocolate",
    search: "CHOCOLATE",
    image: "/categories/chocolate.webp",
    badge: "Trending"
  },
  {
    name: "Pooja Items",
    search: "POOJA ITEMS",
    image: "/categories/pooja-items.webp"
  },
  {
    name: "Bulbs",
    search: "bulb",
    image: "/categories/bulb.webp"
  },
  {
    name: "Detergent Bar",
    search: "DETERGENT BAR",
    image: "/categories/detergent-bar.webp"
  },
  {
    name: "Stationery",
    search: "STATIONERY",
    image: "/categories/stationery.webp",
    badge: "Must Have"
  },
  {
    name: "Toys",
    search: "TOYS",
    image: "/categories/toys.webp"
  },
  {
    name: "Detergent Powder",
    search: "DETERGENT POWDER",
    image: "/categories/detergent.webp"
  },
  {
    name: "Baby Care",
    search: "BABY CARE",
    image: "/categories/baby-care.webp",
    badge: "New"
  },
  {
    name: "Toothpaste",
    search: "TOOTHPASTE",
    image: "/categories/toothpaste.webp"
  },
  {
    name: "Kids Toy",
    search: "KIDS TOY",
    image: "/categories/kids-toy.webp"
  },
  {
    name: "Clothing",
    search: "CLOTHING",
    image: "/categories/fashion.webp",
    badge: "Trending"
  },
  {
    name: "Clothes",
    search: "CLOTHES",
    image: "/categories/clothes.webp"
  },
  {
    name: "Tooth Paste",
    search: "TOOTH PASTE",
    image: "/categories/toothpaste.webp"
  },
  {
    name: "Ditergent",
    search: "DITERGENT",
    image: "/categories/detergent.webp"
  },
  {
    name: "Cloth Gwa",
    search: "CLOTH GWA",
    image: "/categories/folded-fabric.webp"
  },
  {
    name: "Pads",
    search: "PADS",
    image: "/categories/pads.webp",
    badge: "Best Seller"
  },
  {
    name: "Kitchen Items",
    search: "KITCHEN ITEMS",
    image: "/categories/kitchenware.webp"
  }
];

export default function CategoryShowcase() {
  return (
    <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 bg-white">
      
      {/* Search Simulator Bar matching top of image */}
      

      {/* Decorative slider bar indicator */}
      <div className="w-48 h-[3px] bg-gray-100 mx-auto rounded-full mb-8 relative overflow-hidden">
        <div className="absolute left-6 w-12 h-full bg-gray-950 rounded-full" />
      </div>

      {/* Main Header (Exact Screenshot typography and color theme) */}
      <div className="text-center mb-8">
        <span className="text-lg sm:text-xl font-extrabold text-[#f26c50] tracking-tight block">
          Popular Categories
        </span>
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-gray-950 tracking-tight mt-1">
          Delivery in a Flash
        </h2>
      </div>

      {/* Responsive Grid with exact 4-columns matching on mobile */}
      {/* Flipkart Style Two-Row Horizontal Categories */}
<div className="category-scroll overflow-x-auto pb-4">
  <div
    className="
      grid
      grid-rows-2
      grid-flow-col
      auto-cols-[95px]
      sm:auto-cols-[110px]
      gap-x-4
      gap-y-5
      w-max
      px-1
    "
  >
    {categories.map((category) => (
      <Link
        key={category.name}
        href={`/shop?subCategory=${encodeURIComponent(category.search)}`}
        className="group flex flex-col items-center"
      >
        <div
          className="
            relative
            h-20
            w-20
            sm:h-24
            sm:w-24
            rounded-3xl
            bg-gradient-to-br
            from-white
            via-gray-50
            to-green-50
            border
            border-gray-200
            shadow-sm
            transition-all
            duration-300
            group-hover:-translate-y-1
            group-hover:shadow-xl
            group-hover:border-green-400
            flex
            items-center
            justify-center
            overflow-hidden
          "
        >
          <img
            src={category.image}
            alt={category.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
          />

          {category.badge && (
            <div className="absolute top-1.5 right-1.5 rounded-full bg-green-600 px-2 py-[2px] text-[8px] font-bold text-white shadow">
              {category.badge}
            </div>
          )}
        </div>

        <span
          className="
            mt-2
            text-[11px]
            sm:text-[13px]
            font-semibold
            text-center
            text-gray-700
            leading-tight
            line-clamp-2
            transition-colors
            duration-300
            group-hover:text-green-700
          "
        >
          {category.name}
        </span>
      </Link>
    ))}
  </div>
</div>

    </section>
  );
}
