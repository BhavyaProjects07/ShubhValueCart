"use client";
import { useState } from "react";

export default function FilterSidebar({ params, categories, apply, close }) {
  const [category, setCategory] = useState(params.get("category") || "");
  const [min, setMin] = useState(params.get("minPrice") || "");
  const [max, setMax] = useState(params.get("maxPrice") || "");
  const [rating, setRating] = useState(params.get("minRating") || "");
  const [discount, setDiscount] = useState(params.get("minDiscount") || "");
  const field =
    "mt-1 w-full rounded-lg border border-stone-300 bg-white p-2.5 text-sm";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply({
          category,
          minPrice: min,
          maxPrice: max,
          minRating: rating,
          minDiscount: discount,
          ...(category !== (params.get("category") || "") && {
            subCategory: "",
          }),
        });
        close();
      }}
      className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-bold">Filters</h2>
        <button
          type="button"
          onClick={close}
          className="text-sm underline lg:hidden"
        >
          Close
        </button>
      </div>
      <label className="block text-sm font-semibold">
        Category
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={field}
        >
          <option value="">All categories</option>
          {category && !categories.some((c) => c.slug === category) && (
            <option value={category}>{category.replaceAll("-", " ")}</option>
          )}
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        {[
          ["Min price", min, setMin],
          ["Max price", max, setMax],
        ].map(([label, value, set]) => (
          <label key={label} className="text-sm font-semibold">
            {label} (₹)
            <input
              type="number"
              min={label === "Max price" ? min || 0 : 0}
              step="0.01"
              value={value}
              onChange={(e) => set(e.target.value)}
              className={field}
            />
          </label>
        ))}
      </div>
      <label className="block text-sm font-semibold">
        Customer rating
        <select
          className={field}
          value={rating}
          onChange={(e) => setRating(e.target.value)}
        >
          <option value="">Any rating</option>
          {[4, 3, 2].map((r) => (
            <option key={r} value={r}>
              {r} stars &amp; up
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-semibold">
        Discount
        <select
          className={field}
          value={discount}
          onChange={(e) => setDiscount(e.target.value)}
        >
          <option value="">Any discount</option>
          {[10, 20, 30, 40, 50].map((d) => (
            <option key={d} value={d}>
              {d}% or more
            </option>
          ))}
        </select>
      </label>
      <button className="w-full rounded-lg bg-green-800 py-2.5 font-bold text-white">
        Apply filters
      </button>
    </form>
  );
}
