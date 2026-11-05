'use client'

import React, { useEffect } from "react"
import { useDispatch } from "react-redux"
import { fetchProducts } from "@/lib/features/product/productSlice"
import Hero from "@/components/Hero"
import LatestProducts from "@/components/LatestProducts"
import MobileHomepage from "@/components/mobile/MobileHomepage"

export default function HomeClient() {
  const dispatch = useDispatch()

  useEffect(() => {
    // ✅ Keep Redux store populated for cart / storefront features
    dispatch(fetchProducts({}))
  }, [dispatch])

  return (
    <div>
      {/* 📱 Quick-Commerce Mobile Storefront (Blinkit + Flipkart Inspired) */}
      <div className="block lg:hidden">
        <MobileHomepage />
      </div>

      {/* 💻 Desktop Storefront (100% Unchanged) */}
      <div className="hidden lg:block">
        <Hero />
        <LatestProducts />
      </div>
    </div>
  )
}
