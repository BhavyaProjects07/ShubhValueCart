import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { sendBrevoEmail } from "@/lib/brevo";
import { createInventoryAdjustment } from "@/lib/zoho/inventory";

export async function POST(req) {
  try {
    const session = await getSession();
    const userId = session?.userId;
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { orderId } = await req.json();

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        orderItems: { include: { product: true } },
      },
    });

    if (!order) {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    // 🔐 Ownership check
    if (order.userId !== userId) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    // 🚚 Status check (GLOBAL)
    if (order.status !== "ORDER_PLACED") {
      return NextResponse.json(
        { message: "Order cannot be cancelled after shipping" },
        { status: 400 }
      );
    }

    /**
     * 💰 PAYMENT LOGIC
     * COD  → always cancellable (before shipped)
     * RAZORPAY → cancellable ONLY if payment NOT captured (isPaid === false)
     */
    if (order.paymentMethod === "RAZORPAY") {
      if (order.isPaid) {
        return NextResponse.json(
          { message: "Paid orders cannot be cancelled online. Please contact support." },
          { status: 400 }
        );
      }
    }

    // ✅ Atomic Cancellation & Stock Restoration Transaction
    const cancelledOrder = await prisma.$transaction(async (tx) => {
      // 1. Update order status
      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          status: "CANCELLED",
        },
        include: {
          user: true,
          address: true,
          orderItems: { include: { product: true } },
          store: true,
        },
      });

      // 2. Restore stock for all items
      for (const item of order.orderItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { increment: item.quantity },
            inStock: true,
          },
        });
      }

      return updatedOrder;
    });

    // 🔄 Asynchronously restore stock in Zoho Inventory
    const zohoRestockItems = [];
    for (const item of order.orderItems) {
      if (item.product?.zohoItemId) {
        zohoRestockItems.push({
          itemId: item.product.zohoItemId,
          quantityAdjusted: Math.abs(item.quantity), // Positive to restore stock
        });
      }
    }

    if (zohoRestockItems.length > 0) {
      createInventoryAdjustment({
        reason: `Restock: Order #${orderId} Cancelled`,
        description: `Customer cancelled order #${orderId}. Restoring items to inventory.`,
        lineItems: zohoRestockItems,
      }).catch((err) =>
        console.error(`Zoho cancellation restock error for #${orderId}:`, err.message)
      );
    }

    // Customer Email
    await sendBrevoEmail({
      to: cancelledOrder.address?.email,
      subject: "Your ShubhValueCart order has been cancelled",
      htmlContent: `
        <p>Hello ${cancelledOrder.user.name || "Customer"},</p>
        <p>Your order on <strong>ShubhValueCart</strong> has been successfully cancelled.</p>
        <hr/>
        <p><strong>Order ID:</strong> ${cancelledOrder.id}</p>
        <p><strong>Payment Method:</strong> ${cancelledOrder.paymentMethod}</p>
        <p><strong>Status:</strong> CANCELLED</p>
        <hr/>
        <p>If this cancellation was not made by you, please contact us immediately.</p>
        <p>
          Regards,<br/>
          <strong>Team ShubhValueCart</strong><br/>
          <a href="https://www.shubhavaluecart.in">www.shubhavaluecart.in</a>
        </p>
      `,
    });

    // Admin Email
    await sendBrevoEmail({
      to: process.env.ADMIN_EMAIL,
      subject: "Order Cancelled – Stock Restored",
      htmlContent: `
        <p>Hello Admin,</p>
        <p>An order has been cancelled by the customer. Stock has been automatically restored in database and Zoho.</p>
        <hr/>
        <p><strong>Order ID:</strong> ${cancelledOrder.id}</p>
        <p><strong>Customer:</strong> ${cancelledOrder.user.name} (${cancelledOrder.user.phone})</p>
        <p><strong>Total:</strong> ₹${cancelledOrder.total}</p>
        <p><strong>Status:</strong> CANCELLED</p>
        <hr/>
        <p>
          <a href="https://www.shubhavaluecart.in/admin">Open Admin Dashboard</a>
        </p>
      `,
    });

    return NextResponse.json({ success: true, message: "Order cancelled and stock restored." });
  } catch (error) {
    console.error("Order cancel error:", error);
    return NextResponse.json(
      { message: error.message || "Failed to cancel order" },
      { status: 500 }
    );
  }
}
