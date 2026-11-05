import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const MAX_FEED_LIMIT = 500;
const DEFAULT_BATCH_SIZE = 18;

const SLUG_CATEGORY_MAP = {
  "super-saver-grocery": [
    "Food & Grocery", "Staples & Cooking", "Groceries", "Cooking", "ATTA", "BESAN", "DAAL",
    "DAL", "FLOUR", "GRAIN", "GRAINS", "OILS", "MUSTARD OIL", "GHEE", "RICE", "SALT",
    "SPICES", "MASALAS", "MASALE", "SPICEE", "SPICY&MASALA", "PULSES", "SUGAR", "SUJI",
    "RAJMA", "SABUDANA", "POHA", "ACHAR", "PICKLES", "PAPAD", "DRY FRUITS", "SOYA BARI",
    "VERMICELLI", "FOOD", "FOOD ITEMS", "BASIC NEEDS", "DAILY NEED", "DAILY NEEDS", "DALY NEEDS"
  ],
  "fresh-fruits-vegetables": [
    "FRUITS & VEG", "Food & Grocery", "Groceries", "SEEDS", "FOOD", "FOOD ITEMS"
  ],
  "household-beauty": [
    "Personal Care", "Body Care", "BODY CARE", "BODYCARE", "FACE CARE", "FACE CREAM", "FACECREAM",
    "FACE WASH", "FACEWASH", "FACE SERUM", "FACE BLEACH", "FACE POWDER", "SKIN CARE", "HAIR CARE",
    "HAIR OIL", "HAIR SHAMPOO", "HAIR SERUM", "HAIR CREAM", "HAIR GEL", "HAIR COLOUR", "SHAMPOO",
    "CONDITIONER", "CONTIONER", "BATH SOAP", "BATH SHOP", "SOAP", "SOAP ITEMS", "BODY WASH",
    "BODY LOTION", "BODY MILK", "HAND WASH", "TOOTH PASTE", "TOOTHPASTE", "THOOTPESTST", "TOOTHBRUSH",
    "COSMETICS", "MAKEUP", "EYE MAKEUP", "NAIL POLISH", "PERFUME", "PARFUM", "DEO", "FRAGNACE",
    "GROOMING", "SHAVING GEL", "SHAVING ITEM", "RAZOR", "SUNSCREEN", "VASELINE", "ROSE WATERS",
    "Home & Cleaning", "Home Cleaning", "Household", "Household Essentials", "HOMECARE", "HOUSE KEEPING",
    "CLEANING ITEMS", "BATHROOM ITEMS", "TOILET ITEMS", "DISH WASH", "DISHWASH", "DISWASH LIQUID",
    "LAUNDRY", "DETERGENT BAR", "DETERGENT LIQUID", "DETERGENT POWDER", "DITERGENT", "TIDE SURF",
    "SURF EXCEL LIQUID 1L", "WASHING ITEMS", "WASHING POWER", "FLOOR CLEANER", "PHENYLE", "FINAYAL",
    "ACID", "AIR FRESHENERS", "ROOM SPRAY", "CAR FRESHNER", "FRESHERS", "BROOMS", "JADU", "WIPER", "WIPES"
  ],
  "munchies-snacks": [
    "SNACKS", "SNAKES", "CHIPS", "NAMKEEN", "NAMKIN", "NAMKKEN", "BISCUITS", "BUISCUT",
    "COOKIES", "CHOCO BISCUTS", "RUSK", "TOST", "CHOCOLATE", "CHOCLATE", "SWEETS", "METHAI",
    "CANDY", "CHEWGUM", "BOOMER", "GEMS", "MINT", "MOUTH FRESHNER", "ICE CREAM", "PUFFS",
    "MACARONI", "MAGGI", "NOODLES", "PASTA", "KETCHUP", "TOMATO KETCHUP", "SAUCE", "VEEBA VEG",
    "SOUP", "DRINKS", "DRINGS", "COLD DRINK", "SOFT DRINK", "DEW", "SODA", "JUICE", "SHAKES",
    "WATER", "ENERGY DRINK", "ENERY", "THANDAI", "TEA", "GREEN TEA", "COFFEE POWDER", "BOOST"
  ],
  "kids-toys-fashion": [
    "TOYS", "Toys & Kids", "KIDS TOY", "KID TOY", "CAR TOY", "DRONE TOYS", "GIFT",
    "CLOTHING", "CLOTHES", "CLOTH", "Fashion", "CLOTH CARE", "CLOTH APRIL", "CLOTH GWA",
    "CLOTHE FEB", "FROCKS", "KURTA PAJAMA", "LEHNGA", "PANTS", "BOYS SUIT", "KIDS SUIT",
    "KIDS JAQURED SUIT", "SWEAT SHIRT SET", "QUILTED SUIT", "HODIES PAJAMA", "HOODIES PAJAMA",
    "WINTER WEAR", "Baby Care", "BABY CARE", "BABY BARE", "BABY PRODECT", "BABY CREAM",
    "BABY POWDER", "DIPER", "STATIONERY", "Stationery", "BOOKS", "PENCIL", "CRAYONS", "SHCOOL"
  ],
};

/**
 * High-performance cursor-based infinite product loading feed.
 * Deterministic pagination using (createdAt, id), minimal payload projection,
 * and session-capped at 500 products.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const cursor = searchParams.get("cursor"); // Last product ID
    const limit = Math.min(24, Math.max(6, Number(searchParams.get("limit")) || DEFAULT_BATCH_SIZE));
    const sessionCount = Number(searchParams.get("sessionCount")) || 0;
    const category = searchParams.get("category");
    const search = searchParams.get("search");

    // Ceiling check: Stop once 500 products are loaded in the session
    if (sessionCount >= MAX_FEED_LIMIT) {
      return NextResponse.json({
        success: true,
        products: [],
        nextCursor: null,
        hasMore: false,
        loadedCount: sessionCount,
        maxProducts: MAX_FEED_LIMIT,
        message: "You have reached the end of the quick-commerce catalogue feed.",
      });
    }

    // Determine how many items remain before hitting 500
    const remainingAllowed = MAX_FEED_LIMIT - sessionCount;
    const take = Math.min(limit, remainingAllowed);

    // Build Prisma query filter
    const where = {
      store: { isActive: true },
    };

    if (category && category !== "all") {
      const mappedList = SLUG_CATEGORY_MAP[category.toLowerCase()];
      if (mappedList && Array.isArray(mappedList)) {
        where.category = { in: mappedList };
      } else {
        where.OR = [
          { category: { equals: category, mode: "insensitive" } },
          { subCategory: { equals: category, mode: "insensitive" } },
        ];
      }
    }

    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { category: { contains: q, mode: "insensitive" } },
        { itemCode: { contains: q, mode: "insensitive" } },
      ];
    }

    // Cursor-based pagination options
    const queryOptions = {
      where,
      take: take + 1, // Fetch 1 extra to accurately determine hasMore
      orderBy: [
        { inStock: "desc" }, // Prioritize in-stock items
        { createdAt: "desc" },
        { id: "desc" },
      ],
      select: {
        id: true,
        name: true,
        itemCode: true,
        price: true,
        mrp: true,
        stock: true,
        inStock: true,
        images: true,
        category: true,
        subCategory: true,
        rating: {
          select: {
            rating: true,
          },
        },
      },
    };

    if (cursor) {
      queryOptions.cursor = { id: cursor };
      queryOptions.skip = 1; // Skip the cursor itself
    }

    const rawProducts = await prisma.product.findMany(queryOptions);

    let hasMore = rawProducts.length > take;
    const productsToReturn = hasMore ? rawProducts.slice(0, take) : rawProducts;

    const nextCursor =
      productsToReturn.length > 0
        ? productsToReturn[productsToReturn.length - 1].id
        : null;

    const newSessionCount = sessionCount + productsToReturn.length;
    if (newSessionCount >= MAX_FEED_LIMIT) {
      hasMore = false;
    }

    // Normalize ratings and discounts for quick-commerce rendering
    const products = productsToReturn.map((p) => {
      const price = Number(p.price) || 0;
      const mrp = Number(p.mrp) || price;
      const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

      let avgRating = 0;
      const reviewCount = p.rating?.length || 0;
      if (reviewCount > 0) {
        const total = p.rating.reduce((sum, r) => sum + (Number(r.rating) || 0), 0);
        avgRating = Number((total / reviewCount).toFixed(1));
      }

      return {
        id: p.id,
        name: p.name,
        itemCode: p.itemCode,
        price,
        mrp,
        discount,
        stock: p.stock,
        inStock: p.inStock,
        image: p.images?.[0] || "/placeholder.svg",
        images: p.images || [],
        category: p.category,
        subCategory: p.subCategory,
        rating: avgRating,
        reviewCount,
      };
    });

    return NextResponse.json(
      {
        success: true,
        products,
        nextCursor,
        hasMore,
        loadedCount: newSessionCount,
        maxProducts: MAX_FEED_LIMIT,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=10, stale-while-revalidate=30",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/products/feed error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load product feed" },
      { status: 500 }
    );
  }
}

