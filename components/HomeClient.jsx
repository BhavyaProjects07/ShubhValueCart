'use client'

import React, { useEffect, useState } from "react"
import { useDispatch } from "react-redux"
import { fetchProducts } from "@/lib/features/product/productSlice"
import Hero from "@/components/Hero"
import LatestProducts from "@/components/LatestProducts"
import ClothingCollection from "./ClothingCollection"
import axios from "axios"
import MobileHomepage from "@/components/mobile/MobileHomepage"

export default function HomeClient() {
  const dispatch = useDispatch()
  const [clothes,setClothes] = useState([])
  useEffect(() => {
    const ctrl = new AbortController();
    axios.get("/api/products?category=clothing&limit=6",{signal:ctrl.signal}).then(({data})=>setClothes(data.products)).catch(()=>{});
    return () => ctrl.abort();
  }, [])
  const clothing = <ClothingCollection products={clothes}/>

  useEffect(() => {
    // ✅ Keep Redux store populated for cart / storefront features
    dispatch(fetchProducts({}))
  }, [dispatch])

  return (
    <div>
      {/* 📱 Quick-Commerce Mobile Storefront (Blinkit + Flipkart Inspired) */}
      <div className="block lg:hidden">
        <MobileHomepage clothing={clothing}/>
      </div>

      {/* 💻 Desktop Storefront (100% Unchanged) */}
      <div className="hidden lg:block">
        <Hero />
        {clothing}
        <LatestProducts />
      </div>
      <a href="/categories/credits.txt" className="block px-4 py-2 text-center text-xs text-gray-600 underline">
        Category photo credits
      </a>
    </div>
  )
}
