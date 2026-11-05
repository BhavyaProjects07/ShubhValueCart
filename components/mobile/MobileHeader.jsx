"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  MapPin,
  ChevronDown,
  User,
  Mic,
  X,
  Sparkles,
  Smartphone,
} from "lucide-react";
import LocationModal from "@/components/LocationModal";
import LoginModal from "@/components/LoginModal";
import { useAuth } from "@/contexts/AuthContext";
import { assets } from "@/assets/assets";

export default function MobileHeader({ selectedAddress, onAddressChange }) {
  const router = useRouter();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showAppStrip, setShowAppStrip] = useState(true);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (search.trim()) {
      router.push(`/shop?search=${encodeURIComponent(search.trim())}`);
    }
  };

  const deliveryDisplay = selectedAddress
    ? `${selectedAddress.locality || selectedAddress.street || selectedAddress.name || "Dholpur"}`
    : "Defence Colony, Dholpur (Select)";

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.04)] lg:hidden font-sans">
        {/* 1. App Promotion Strip (Blinkit style) */}
        {showAppStrip && (
          <div className="bg-[#15803d] text-white px-3 py-1.5 flex items-center justify-between text-xs transition-all">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAppStrip(false)}
                className="text-white/80 hover:text-white p-0.5"
                aria-label="Dismiss app banner"
              >
                <X size={14} />
              </button>
              <div className="flex items-center gap-1.5">
                <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider">
                  Shubh App
                </span>
                <span className="font-medium text-[11px] truncate">
                  Get The App For 10-Min Delivery
                </span>
              </div>
            </div>
            <a
              href="tel:918955497322"
              className="bg-white text-[#15803d] px-2.5 py-0.5 rounded-full text-[11px] font-extrabold shadow-sm hover:bg-gray-100 shrink-0"
            >
              Order Now
            </a>
          </div>
        )}

        {/* 2. Delivery Time, Location & Account Header */}
        <div className="px-3.5 pt-2.5 pb-2 flex items-center justify-between gap-3">
          <div
            onClick={() => setShowLocationModal(true)}
            className="flex-1 min-w-0 cursor-pointer active:opacity-75 transition-opacity"
          >
            <div className="flex items-center gap-1 text-[13px] font-black tracking-tight text-gray-900 leading-none">
              <span>Delivery in</span>
              <span className="text-[#0a6c3d] font-extrabold">10-15 mins</span>
              <Sparkles size={12} className="text-amber-500 fill-amber-500 animate-pulse" />
            </div>

            <div className="flex items-center gap-1 mt-1 text-[11px] text-gray-500 leading-tight">
              <MapPin size={12} className="text-[#0a6c3d] shrink-0" />
              <span className="truncate max-w-[210px] font-medium text-gray-700">
                {deliveryDisplay}
              </span>
              <ChevronDown size={12} className="text-gray-400 shrink-0" />
            </div>
          </div>

          {/* Account / User Avatar */}
          <div className="shrink-0 flex items-center gap-2">
            {user ? (
              <Link
                href="/profile"
                className="w-8 h-8 rounded-full border border-gray-200 overflow-hidden bg-gray-100 flex items-center justify-center active:scale-95 transition-transform"
                aria-label="My Account"
              >
                {user.image ? (
                  <img src={user.image} alt={user.name || "User"} className="w-full h-full object-cover" />
                ) : (
                  <User size={18} className="text-gray-700" />
                )}
              </Link>
            ) : (
              <button
                onClick={() => setShowLoginModal(true)}
                className="w-8 h-8 rounded-full border border-[#0a6c3d]/30 bg-[#0a6c3d]/10 text-[#0a6c3d] flex items-center justify-center active:scale-95 transition-transform"
                aria-label="Login"
              >
                <User size={16} strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>

        {/* 3. Search Bar (Quick-Commerce Pill) */}
        <div className="px-3 pb-2.5">
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-2 bg-[#f4f4f5] rounded-xl px-3 py-2 border border-gray-200/60 focus-within:bg-white focus-within:border-[#0a6c3d] focus-within:ring-2 focus-within:ring-[#0a6c3d]/10 transition-all"
          >
            <Search size={16} className="text-gray-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder='Search for "atta", "dal", "chips", "soap"...'
              className="flex-1 min-w-0 bg-transparent text-[13px] text-gray-900 outline-none placeholder:text-gray-400 font-normal"
            />
            <button
              type="submit"
              className="text-gray-400 hover:text-[#0a6c3d] p-0.5 active:scale-90 transition-transform"
              aria-label="Search"
            >
              <Mic size={16} />
            </button>
          </form>
        </div>
      </header>

      {/* Modals */}
      {showLocationModal && (
        <LocationModal
          isOpen={showLocationModal}
          onClose={() => setShowLocationModal(false)}
        />
      )}

      {showLoginModal && (
        <LoginModal
          isOpen={showLoginModal}
          onClose={() => setShowLoginModal(false)}
        />
      )}
    </>
  );
}

