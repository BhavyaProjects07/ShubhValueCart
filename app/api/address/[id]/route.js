import { getSession } from "@/lib/auth";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

function cleanStr(val) {
  return typeof val === "string" ? val.trim() : (val ?? "");
}

export async function PATCH(request, { params }) {
  try {
    const session = await getSession();
    const userId = session?.userId;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json({ error: "Address ID is required" }, { status: 400 });
    }

    const existing = await prisma.address.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Address not found" }, { status: 404 });
    }

    const body = await request.json();
    const input = body.address || body;

    const street = cleanStr(input.street);
    const city = cleanStr(input.city);
    const state = cleanStr(input.state);
    const zip = String(cleanStr(input.zip));

    if (!street || !city || !state || !zip) {
      return NextResponse.json(
        { error: "Street, city, state, and PIN code are required." },
        { status: 400 }
      );
    }

    const updatedAddress = await prisma.address.update({
      where: { id: existing.id },
      data: {
        name: cleanStr(input.name) || existing.name,
        email: input.email !== undefined ? cleanStr(input.email) : existing.email,
        phone: cleanStr(input.phone) || existing.phone,
        street,
        city,
        state,
        zip,
        country: cleanStr(input.country) || existing.country || "India",
        landmark:
          input.landmark !== undefined
            ? (cleanStr(input.landmark) || null)
            : existing.landmark,
      },
    });

    return NextResponse.json({
      success: true,
      address: updatedAddress,
      message: "Address updated successfully",
    });
  } catch (error) {
    console.error("UPDATE ADDRESS [id] ERROR:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update address" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getSession();
    const userId = session?.userId;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json({ error: "Address ID is required" }, { status: 400 });
    }

    await prisma.address.deleteMany({
      where: {
        id,
        userId,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Address deleted successfully",
    });
  } catch (error) {
    console.error("DELETE ADDRESS [id] ERROR:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete address" },
      { status: 500 }
    );
  }
}
