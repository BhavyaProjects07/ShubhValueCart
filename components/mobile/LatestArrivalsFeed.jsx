"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import ProductCard from "@/components/ProductCard";
import { Sparkles, Loader2, CheckCircle2 } from "lucide-react";
import { useDispatch } from "react-redux";
import { addToCart } from "@/lib/features/cart/cartSlice";
import toast from "react-hot-toast";

const MAX_PRODUCTS = 500;
const BATCH_SIZE = 18;

export default function LatestArrivalsFeed({ initialCategory = "all" }) {
  const dispatch = useDispatch();
  const [products, setProducts] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [initialLoaded, setInitialLoaded] = useState(false);

  const isFetchingRef = useRef(false);
  const observerTargetRef = useRef(null);
  const sessionCountRef = useRef(0);

  // Add to cart handler
  const handleAdd = useCallback((product) => {
    if (!product || !product.id) return;
    dispatch(addToCart({ productId: product.id }));
    toast.success(`Added ${product.name} to cart`, {
      id: `cart-${product.id}`,
      duration: 1500,
      position: "bottom-center",
    });
  }, [dispatch]);

  // Load batch function
  const loadBatch = useCallback(async (currentCursor = null, reset = false) => {
    if (isFetchingRef.current) return;
    if (!reset && (!hasMore || sessionCountRef.current >= MAX_PRODUCTS)) return;

    try {
      isFetchingRef.current = true;
      setLoading(true);

      const params = new URLSearchParams({
        limit: String(BATCH_SIZE),
        sessionCount: String(reset ? 0 : sessionCountRef.current),
      });

      if (currentCursor && !reset) {
        params.set("cursor", currentCursor);
      }

      if (initialCategory && initialCategory !== "all") {
        params.set("category", initialCategory);
      }

      const { data } = await axios.get(`/api/products/feed?${params.toString()}`);

      if (data.success) {
        setProducts((prev) => (reset ? data.products : [...prev, ...data.products]));
        setCursor(data.nextCursor);
        setHasMore(data.hasMore && (reset ? data.products.length : sessionCountRef.current + data.products.length) < MAX_PRODUCTS);
        sessionCountRef.current = reset ? data.products.length : sessionCountRef.current + data.products.length;
      }
    } catch (err) {
      console.error("Feed load error:", err);
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
      setInitialLoaded(true);
    }
  }, [hasMore, initialCategory]);

  // Initial load
  useEffect(() => {
    sessionCountRef.current = 0;
    setProducts([]);
    setCursor(null);
    setHasMore(true);
    loadBatch(null, true);
  }, [initialCategory]);

  // IntersectionObserver for Infinite Scroll
  useEffect(() => {
    if (!hasMore || loading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isFetchingRef.current && hasMore) {
          loadBatch(cursor);
        }
      },
      {
        rootMargin: "300px",
        threshold: 0.1,
      }
    );

    const currentTarget = observerTargetRef.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) observer.unobserve(currentTarget);
    };
  }, [cursor, hasMore, loading, loadBatch]);

  // Modern scrollend fallback optimization to defer heavy rendering
  useEffect(() => {
    const handleScrollEnd = () => {
      if (
        window.innerHeight + window.scrollY >= document.body.offsetHeight - 500 &&
        !isFetchingRef.current &&
        hasMore
      ) {
        loadBatch(cursor);
      }
    };

    if ("onscrollend" in window) {
      window.addEventListener("scrollend", handleScrollEnd, { passive: true });
      return () => window.removeEventListener("scrollend", handleScrollEnd);
    }
  }, [cursor, hasMore, loadBatch]);

  return (
    <section className="px-3 pt-5 pb-20 lg:hidden font-sans">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0a6c3d] bg-green-50 px-2 py-0.5 rounded-full">
              Catalogue Feed
            </span>
            <span className="text-[11px] font-semibold text-gray-400">
              {products.length} of {Math.min(MAX_PRODUCTS, 500)}
            </span>
          </div>
          <h2 className="text-[18px] font-black text-gray-900 tracking-tight leading-tight mt-1">
            Latest Arrivals & Fresh Stock
          </h2>
        </div>
      </div>

      {/* 3-Column Dense Quick-Commerce Product Grid */}
      <div className="grid grid-cols-3 gap-2">
        {products.map((product) => (
          <div
            key={product.id}
            className="bg-white rounded-xl border border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.03)] p-1.5 flex flex-col"
          >
            <ProductCard product={product} onAdd={handleAdd} />
          </div>
        ))}

        {/* Skeleton cards while fetching next batch */}
        {loading &&
          Array.from({ length: 6 }).map((_, i) => (
            <div
              key={`skel-${i}`}
              className="bg-white rounded-xl border border-gray-100 p-2 h-[180px] animate-pulse flex flex-col justify-between"
            >
              <div className="w-full aspect-square bg-gray-100 rounded-lg" />
              <div className="space-y-1.5 mt-2">
                <div className="h-2.5 bg-gray-100 rounded w-full" />
                <div className="h-2 bg-gray-100 rounded w-2/3" />
                <div className="h-3 bg-gray-200 rounded w-1/2 mt-1" />
              </div>
            </div>
          ))}
      </div>

      {/* Intersection Observer Sentinel */}
      <div ref={observerTargetRef} className="h-10 w-full flex items-center justify-center mt-4">
        {loading && (
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-400">
            <Loader2 size={16} className="animate-spin text-[#0a6c3d]" />
            <span>Loading fresh products...</span>
          </div>
        )}
      </div>

      {/* End of list banner */}
      {!hasMore && initialLoaded && (
        <div className="mt-6 p-4 rounded-2xl bg-gray-50 border border-gray-200/80 text-center space-y-1">
          <CheckCircle2 size={24} className="text-[#0a6c3d] mx-auto" />
          <p className="text-xs font-bold text-gray-800">
            You've explored all {products.length} quick-commerce products!
          </p>
          <p className="text-[11px] text-gray-500">
            Looking for something specific? Use the search bar above.
          </p>
        </div>
      )}
    </section>
  );
}

