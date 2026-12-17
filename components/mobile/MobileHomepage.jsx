"use client";

import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import CategoryScrollNav from "./CategoryScrollNav";
import MobileHeroCarousel from "./MobileHeroCarousel";
import FeaturedCollectionsStrip from "./FeaturedCollectionsStrip";
import FestiveBannerStrip from "./FestiveBannerStrip";
import MidPromoBanners from "./MidPromoBanners";
import FestiveSpecialsRow from "./FestiveSpecialsRow";
import FestiveThemedSectionHeader from "./FestiveThemedSectionHeader";
import CategoryDiscoveryGrid from "./CategoryDiscoveryGrid";
import ProductCollectionSection from "./ProductCollectionSection";
import LatestArrivalsFeed from "./LatestArrivalsFeed";
import { useDispatch } from "react-redux";
import { addToCart } from "@/lib/features/cart/cartSlice";
import toast from "react-hot-toast";

export default function MobileHomepage({clothing}) {
  const dispatch = useDispatch();
  const [activeCategory, setActiveCategory] = useState("all");
  const [homeData, setHomeData] = useState({
    sections: [],
    categoryGridMap: {},
    categoryList: null,
    banners: [],
    collections: {},
  });
  const [loading, setLoading] = useState(true);

  // Quick add to cart handler
  const handleAddToCart = useCallback(
    (product) => {
      if (!product || !product.id) return;
      dispatch(addToCart({ productId: product.id }));
      toast.success(`Added ${product.name} to cart`, {
        id: `cart-${product.id}`,
        duration: 1500,
        position: "bottom-center",
      });
    },
    [dispatch]
  );

  useEffect(() => {
    const fetchSections = async () => {
      try {
        const { data } = await axios.get("/api/mobile/sections");
        if (data.success) {
          setHomeData(data);
        }
      } catch (err) {
        console.error("Failed to fetch mobile sections:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSections();
  }, []);

  const { categoryGridMap, banners, collections } = homeData;

  return (
    <div className="lg:hidden min-h-screen bg-[#fafafa] text-gray-900 pb-20 font-sans">
      {/* 1. Sticky Horizontal Category Navigation */}
      <CategoryScrollNav
        categories={homeData.categoryList}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
      />

      {/* When a specific category is selected from the top nav bar, jump straight to that category feed */}
      {activeCategory !== "all" ? (
        <div className="pt-2">
          <LatestArrivalsFeed key={activeCategory} initialCategory={activeCategory} />
        </div>
      ) : (
        <>
          {/* 2. Hero Promotional Banners Carousel (Taller, Rich Gradients & Badges) */}
          <MobileHeroCarousel banners={banners} />

          {/* 3. Blinkit-Inspired "Featured this week" Colorful Card Strip */}
          <FeaturedCollectionsStrip />
          {clothing}

          {/* 4. Category Discovery Grid 1: Grocery & Kitchen */}
          {categoryGridMap["Grocery & Kitchen"] && (
            <CategoryDiscoveryGrid
              sectionTitle="Grocery & Kitchen"
              subtitle="Daily staples & cooking essentials"
              badge="Daily Fresh"
              badgeColor="text-[#0a6c3d] bg-emerald-50 border-emerald-200"
              categories={categoryGridMap["Grocery & Kitchen"]}
            />
          )}

          {/* 5. Blinkit/Flipkart High-Contrast Festive Promo Strip */}
          <FestiveBannerStrip
            badge="Special Festive Offer"
            title="Buy any 2 Gift Sets or Daily Staples at Flat ₹199"
            link="/shop?filter=deals"
            bgGradient="from-[#7f1d1d] via-[#991b1b] to-[#b45309]"
          />

          {/* 6. Product Collection 1: Best Sellers (Warm Champagne Gradient) */}
          {collections["best-sellers"] && collections["best-sellers"].length > 0 && (
            <ProductCollectionSection
              title="Best Sellers in Dholpur"
              subtitle="Most popular items bought by neighbors"
              badge="Top Rated"
              badgeColor="text-amber-900 bg-amber-300 border-amber-400"
              bgGradient="from-amber-100/70 via-orange-50/40 to-white"
              products={collections["best-sellers"]}
              viewAllLink="/shop?filter=best-sellers"
              onAddProduct={handleAddToCart}
            />
          )}

          {/* 7. Category Discovery Grid 2: Snacks & Drinks */}
          {categoryGridMap["Snacks & Drinks"] && (
            <CategoryDiscoveryGrid
              sectionTitle="Snacks & Drinks"
              subtitle="Cravings, chips, biscuits & chilled beverages"
              badge="Munchies Mania"
              badgeColor="text-orange-900 bg-orange-50 border-orange-200"
              categories={categoryGridMap["Snacks & Drinks"]}
            />
          )}

          {/* 8. Blinkit-Inspired Mid Promotional Banners (Duo High-Impact Cards) */}
          <MidPromoBanners />

          {/* 9. Category Discovery Grid 3: Beauty & Personal Care */}
          {categoryGridMap["Beauty & Personal Care"] && (
            <CategoryDiscoveryGrid
              sectionTitle="Beauty & Personal Care"
              subtitle="Face care, hair oil, soaps & grooming"
              badge="Festive Glow"
              badgeColor="text-pink-900 bg-pink-50 border-pink-200"
              categories={categoryGridMap["Beauty & Personal Care"]}
            />
          )}

          {/* 10. Blinkit-Inspired Festive Specials & Arched Gifting Cards */}
          <FestiveSpecialsRow />

          {/* 11. Product Collection 2: Top Deals (Fresh Mint Gradient) */}
          {collections["top-deals"] && collections["top-deals"].length > 0 && (
            <ProductCollectionSection
              title="Top Festive Deals"
              subtitle="Discounts up to 40% OFF"
              badge="Special Offers"
              badgeColor="text-emerald-900 bg-emerald-300 border-emerald-400"
              bgGradient="from-emerald-100/60 via-green-50/30 to-white"
              products={collections["top-deals"]}
              viewAllLink="/shop?filter=deals"
              onAddProduct={handleAddToCart}
            />
          )}

          {/* 12. Category Discovery Grid 4: Household & Lifestyle */}
          {categoryGridMap["Household & Lifestyle"] && (
            <CategoryDiscoveryGrid
              sectionTitle="Household & Lifestyle"
              subtitle="Cleaning items, toys, bulbs & essentials"
              badge="Home Essentials"
              badgeColor="text-indigo-900 bg-indigo-50 border-indigo-200"
              categories={categoryGridMap["Household & Lifestyle"]}
            />
          )}

          {/* 13. Festive Ornate Header Band (Blinkit / Flipkart Style) */}
          <FestiveThemedSectionHeader
            themeText="THIS FESTIVE SEASON"
            subText="Trending Products Handpicked For You"
            bgColor="bg-[#0c2340]"
            accentColor="text-[#fde047]"
          />

          {/* 14. 3-Column Infinite Product Feed */}
          <LatestArrivalsFeed initialCategory="all" />
        </>
      )}
    </div>
  );
}
