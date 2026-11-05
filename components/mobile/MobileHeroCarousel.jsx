"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";

export default function MobileHeroCarousel({ banners = [] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  // Clean fallback banners without gradient overlays
  const defaultBanners = [
    {
      id: "b1",
      image: "https://ik.imagekit.io/rsjsqdge7/tr:q-auto:f-webp:w-1600/banners/1792590071792-Shubh_Value_Cart_Mega_Save_Sale_8pmSRli48.png",
      title: "Mega Save Sale",
      link: "/shop?filter=deals",
    },
    {
      id: "b2",
      image: "https://ik.imagekit.io/rsjsqdge7/tr:q-auto:f-webp:w-1600/banners/1789559859605-ChatGPT_Image_Sep_16__2026__05_14_54_PM_byKpMZ33M.png",
      title: "Daily Need Items",
      link: "/shop?category=food-grocery",
    },
    {
      id: "b3",
      image: "https://ik.imagekit.io/rsjsqdge7/tr:q-auto:f-webp:w-1600/banners/1789559822962-ChatGPT_Image_Sep_16__2026__05_19_22_PM_EEM_b-iXGA.png",
      title: "Cosmetics & Beauty",
      link: "/shop?category=personal-care",
    },
    {
      id: "b4",
      image: "https://ik.imagekit.io/rsjsqdge7/tr:q-auto:f-webp:w-1600/banners/1789559909068-ChatGPT_Image_Sep_16__2026__05_26_05_PM_JVwJU1uXH.png",
      title: "Kids & Toys",
      link: "/shop?category=toys-kids",
    },
  ];

  const bannerList = banners.length > 0 ? banners : defaultBanners;

  // Auto rotation
  useEffect(() => {
    if (bannerList.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % bannerList.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [bannerList.length]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    const diff = touchStartX.current - touchEndX.current;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        // Swipe left
        setCurrentIndex((prev) => (prev + 1) % bannerList.length);
      } else {
        // Swipe right
        setCurrentIndex((prev) => (prev - 1 + bannerList.length) % bannerList.length);
      }
    }
  };

  return (
    <div className="relative px-3 pt-2.5 pb-1 lg:hidden overflow-hidden font-sans">
      {/* 
        Clean banner container:
        Natural image display with NO gradient overlay, NO artificial tints, 
        and NO overlaid text so the original banner graphics display cleanly.
      */}
      <div
        className="relative aspect-[16/8] w-full rounded-2xl overflow-hidden shadow-sm border border-gray-100/90 bg-gray-50"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {bannerList.map((banner, index) => {
          const isActive = index === currentIndex;
          const targetLink = banner.link || "/shop";

          return (
            <Link
              key={banner.id || index}
              href={targetLink}
              prefetch
              className={`absolute inset-0 transition-opacity duration-500 ease-in-out ${
                isActive ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0"
              }`}
            >
              {/* Pure banner image with natural colors */}
              <img
                src={banner.image}
                alt={banner.title || "Shubh Value Cart Banner"}
                className="w-full h-full object-cover select-none"
                loading={index === 0 ? "eager" : "lazy"}
              />
            </Link>
          );
        })}
      </div>

      {/* Dots Indicator */}
      {bannerList.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-2">
          {bannerList.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentIndex(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === currentIndex
                  ? "w-6 bg-[#0a6c3d]"
                  : "w-1.5 bg-gray-300 hover:bg-gray-400"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
