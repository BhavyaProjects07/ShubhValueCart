"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { SlidersHorizontal } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import ProductCard from "./ProductCard";
import FilterSidebar from "./store/FilterSidebar";
import { addToCart } from "@/lib/features/cart/cartSlice";

function ShopContent() {
  const params = useSearchParams(),
    router = useRouter(),
    dispatch = useDispatch();
  const query = params.toString();
  const [categories, setCategories] = useState([]);
  const [response, setResponse] = useState(null);
  const [open, setOpen] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    axios
      .get("/api/categories", { signal: ctrl.signal })
      .then(({ data }) => setCategories(data.categories))
      .catch(() => {});
    return () => ctrl.abort();
  }, []);
  useEffect(() => {
    const ctrl = new AbortController();
    axios
      .get("/api/products?" + query, { signal: ctrl.signal })
      .then(({ data }) => {
        if (!ctrl.signal.aborted) setResponse({ query, ...data });
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setResponse({ query, error: true });
      });
    return () => ctrl.abort();
  }, [query, retry]);
  function change(values) {
    const next = new URLSearchParams(query);
    next.delete("page");
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    router.push("/shop" + (next.size ? "?" + next : ""), { scroll: false });
  }
  const data = response?.query === query ? response : null;
  const category = params.get("category");
  const title = params.get("search")
    ? "Results for “" + params.get("search") + "”"
    : params.get("subCategory") ||
      categories.find((c) => c.slug === category)?.name ||
      category?.replaceAll("-", " ") ||
      "Shop all products";
  const active = [
    "category",
    "subCategory",
    "minPrice",
    "maxPrice",
    "minRating",
    "minDiscount",
    "filter",
  ].filter((k) => params.get(k));
  const clear = () => change(Object.fromEntries(active.map((k) => [k, ""])));
  const format = {
    minPrice: "From ₹",
    maxPrice: "Up to ₹",
    minRating: "Stars ≥ ",
    minDiscount: "Discount % ≥ ",
  };
  const page = data?.pagination?.page || 1;
  const filters = (
    <FilterSidebar
      key={query}
      params={params}
      categories={categories}
      apply={change}
      close={() => setOpen(false)}
    />
  );
  return (
    <main className="mx-auto min-h-screen max-w-[1440px] bg-stone-50 px-3 pb-16 pt-5 text-stone-900 sm:px-6 lg:px-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold capitalize tracking-tight sm:text-3xl">
            {title}
          </h1>
          <p aria-live="polite" className="mt-1 text-sm text-stone-600">
            {data?.pagination &&
              data.pagination.total +
                (data.pagination.total === 1 ? " product" : " products")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm font-semibold lg:hidden"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <SlidersHorizontal size={16} /> Filters
          </button>
          <label className="text-sm">
            Sort{" "}
            <select
              value={params.get("sort") || "latest"}
              className="rounded-lg border bg-white p-2"
              onChange={(e) => change({ sort: e.target.value })}
            >
              <option value="latest">Newest first</option>
              <option value="price_low_high">Price: low to high</option>
              <option value="price_high_low">Price: high to low</option>
            </select>
          </label>
        </div>
      </div>
      {!!active.length && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {active.map((k) => (
            <button
              key={k}
              onClick={() =>
                change({
                  [k]: "",
                  ...(k === "category" && { subCategory: "" }),
                })
              }
              className="rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs text-green-900"
            >
              {format[k]}
              {params.get(k).replaceAll("-", " ")} ×
            </button>
          ))}
          <button onClick={clear} className="text-sm underline">
            Clear filters
          </button>
        </div>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[15rem_1fr]">
        <aside
          className={
            (open ? "block" : "hidden") + " lg:sticky lg:top-28 lg:block"
          }
        >
          {filters}
        </aside>
        <section aria-label="Products">
          {!data ? (
            <p role="status">Loading products…</p>
          ) : data.error ? (
            <p role="alert">
              Products could not be loaded.{" "}
              <button
                className="underline"
                onClick={() => {
                  setResponse(null);
                  setRetry(retry + 1);
                }}
              >
                Retry
              </button>
            </p>
          ) : data.products.length ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
              {data.products.map((p) => (
                <div
                  className="rounded-xl border border-stone-200 bg-white p-1.5"
                  key={p.id}
                >
                  <ProductCard
                    product={p}
                    onAdd={() => {
                      if (p.hasSizes) return router.push("/product/" + p.id);
                      dispatch(addToCart({ productId: p.id }));
                      toast.success("Added to cart");
                    }}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border bg-white p-8 text-center">
              <p>No products match this selection.</p>
              <button
                className="mt-3 text-green-800 underline"
                onClick={() => router.push("/shop")}
              >
                Browse all products
              </button>
            </div>
          )}
          {data?.pagination?.totalPages > 1 && (
            <nav
              aria-label="Product pages"
              className="mt-6 flex justify-center gap-4 text-sm"
            >
              <button
                disabled={page <= 1}
                onClick={() => change({ page: page - 1 })}
              >
                Previous
              </button>
              <span>
                {page} / {data.pagination.totalPages}
              </span>
              <button
                disabled={page >= data.pagination.totalPages}
                onClick={() => change({ page: page + 1 })}
              >
                Next
              </button>
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}
export default function ShopClient() {
  return (
    <Suspense fallback={<p>Loading shop…</p>}>
      <ShopContent />
    </Suspense>
  );
}
