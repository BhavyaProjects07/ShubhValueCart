import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import authAdmin from "@/middlewares/authAdmin";

/**
 * Public GET: Fetches all configured mobile homepage sections,
 * categories, hero banners, and initial collection previews.
 */
export async function GET() {
  try {
    const [sections, categoryConfigs, banners, sampleDeals] = await Promise.all([
      prisma.mobileHomeSection.findMany({
        where: { isActive: true },
        orderBy: { order: "asc" },
      }),
      prisma.categoryConfig.findMany({
        where: { isActive: true },
        omit: { imageFileId: true, storeId: true },
        orderBy: { order: "asc" },
      }),
      prisma.banner.findMany({
        omit: { imageFileId: true },
        where: { isActive: true },
        orderBy: { order: "desc" },
      }),
      prisma.product.findMany({
        where: { inStock: true, stock: { gt: 0 } },
        take: 12,
        orderBy: { createdAt: "desc" },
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
        },
      }),
    ]);

    // Group categories by parent section (e.g. Grocery & Kitchen, Snacks & Drinks, etc.)
    const categoryGridMap = {};
    for (const cat of categoryConfigs) {
      const parent = cat.parentSection || "Other";
      if (!categoryGridMap[parent]) {
        categoryGridMap[parent] = [];
      }
      categoryGridMap[parent].push(cat);
    }

    return NextResponse.json(
      {
        success: true,
        sections,
        categoryGridMap,
        categoryList: categoryConfigs,
        banners,
        collections: {
          "best-sellers": sampleDeals.slice(0, 6),
          "top-deals": sampleDeals.slice(6, 12),
        },
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/mobile/sections error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load mobile storefront sections" },
      { status: 500 }
    );
  }
}

/**
 * Admin POST: Save section reordering, visibility, or create new sections.
 */
export async function POST(request) {
  try {
    const session = await getSession();
    const userId = session?.userId;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isAdmin = await authAdmin(userId);
    if (!isAdmin) {
      return NextResponse.json({ error: "Forbidden: Admin required" }, { status: 403 });
    }

    const body = await request.json();
    const { action } = body;

    // 1. Reorder / Batch update sections
    if (action === "reorder_sections" && Array.isArray(body.sections)) {
      for (const sec of body.sections) {
        if (sec.id) {
          await prisma.mobileHomeSection.update({
            where: { id: sec.id },
            data: {
              order: Number(sec.order),
              isActive: sec.isActive !== undefined ? Boolean(sec.isActive) : undefined,
              title: sec.title || undefined,
              subtitle: sec.subtitle !== undefined ? sec.subtitle : undefined,
            },
          });
        }
      }
      return NextResponse.json({ success: true, message: "Sections updated successfully" });
    }

    // 2. Toggle single section visibility
    if (action === "toggle_section" && body.sectionId) {
      const current = await prisma.mobileHomeSection.findUnique({
        where: { id: body.sectionId },
      });
      if (!current) {
        return NextResponse.json({ error: "Section not found" }, { status: 404 });
      }
      const updated = await prisma.mobileHomeSection.update({
        where: { id: body.sectionId },
        data: { isActive: !current.isActive },
      });
      return NextResponse.json({ success: true, section: updated });
    }

    // 3. Update category config
    if (action === "update_category" && body.categoryId) {
      const updated = await prisma.categoryConfig.update({
        where: { id: body.categoryId },
        data: {
          name: body.name || undefined,
          ...(body.image !== undefined ? { image: body.image || null, imageFileId: null } : {}),
          bgColor: body.bgColor || undefined,
          parentSection: body.parentSection || undefined,
          order: body.order !== undefined ? Number(body.order) : undefined,
          isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
        },
      });
      return NextResponse.json({ success: true, category: updated });
    }

    // 4. Create new category config
    if (action === "create_category") {
      const created = await prisma.categoryConfig.create({
        data: {
          name: body.name,
          slug: body.slug || body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          parentSection: body.parentSection || "Grocery & Kitchen",
          image: body.image || "/placeholder.svg",
          bgColor: body.bgColor || "#f0fdf4",
          order: Number(body.order) || 0,
          isActive: true,
        },
      });
      return NextResponse.json({ success: true, category: created });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("POST /api/mobile/sections error:", error);
    return NextResponse.json({ error: error.message || "Failed to update" }, { status: 500 });
  }
}

