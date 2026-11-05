"use client";

import React from "react";

/**
 * FestiveThemedSectionHeader
 * Inspired by Blinkit / Flipkart's ornate patterned header band (Screenshots 2 & 5):
 * "THIS FESTIVE SEASON • Look Your Best •"
 */
export default function FestiveThemedSectionHeader({
  themeText = "THIS FESTIVE SEASON",
  subText = "Best Deals Handpicked For You",
  bgColor = "bg-[#0c2340]", // Deep royal midnight navy
  accentColor = "text-[#fde047]", // Festive gold
}) {
  return (
    <div className="w-full my-3 lg:hidden font-sans">
      <div
        className={`w-full ${bgColor} text-white py-2.5 px-4 flex flex-col items-center justify-center relative overflow-hidden shadow-sm`}
      >
        {/* Subtle geometric pattern border top & bottom */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 opacity-80" />
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 opacity-80" />

        {/* Motif Diamonds */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-amber-300 opacity-75">◆ ◈ ◆</span>
          <span className="text-[10px] font-black tracking-[0.2em] uppercase text-white/90">
            {themeText}
          </span>
          <span className="text-[10px] text-amber-300 opacity-75">◆ ◈ ◆</span>
        </div>

        {/* Subtitle */}
        <div className="flex items-center gap-2 mt-0.5">
          <span className={`text-[15px] font-black tracking-tight ${accentColor}`}>
            ✦ {subText} ✦
          </span>
        </div>
      </div>
    </div>
  );
}

