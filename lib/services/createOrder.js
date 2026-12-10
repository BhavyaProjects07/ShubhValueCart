import prisma from "@/lib/prisma";
import { PaymentMethod } from "@prisma/client";

// ---------------- RATE LIMIT (PER USER) ----------------
const rateLimitMap = new Map();

function checkRateLimit(userId) {
  const now = Date.now();
  const windowMs = 10 * 1000; // 10 sec
  const maxRequests = 3;

  if (!rateLimitMap.has(userId)) {
    rateLimitMap.set(userId, []);
  }

  const timestamps = rateLimitMap
    .get(userId)
    .filter((t) => now - t < windowMs);

  if (timestamps.length >= maxRequests) {
    throw new Error("Too many order attempts. Please wait a few seconds.");
  }

  timestamps.push(now);
  rateLimitMap.set(userId, timestamps);
}

// ---------------- IDEMPOTENCY ----------------
async function checkDuplicate(razorpayPaymentId) {
  if (!razorpayPaymentId) return;

  const existing = await prisma.order.findFirst({
    where: { razorpayPaymentId },
  });

  if (existing) {
    throw new Error("Order already created for this payment");
  }
}

function calculateShippingFee(total) {
  if (total >= 1000) {
    return 0;
  }

  if (total >= 500 && total < 1000) {
    return 30;
  }

  return 60;
}

// ---------------- MAIN SERVICE ----------------
export async function createOrder({
  userId,
  addressId,
  items,
  coupon,
  paymentMethod,
  isPaid = false,
  razorpayPaymentId = null,
  razorpayOrderId = null,
  razorpaySignature = null,
}) {
  // ---------------- VALIDATION ----------------
  if (!userId) throw new Error("Unauthorized");
  if (!addressId) throw new Error("Address required");
  if (!items || !Array.isArray(items) || items.length === 0) {
    throw new Error("Invalid items");
  }

  // VALIDATE PAYMENT METHOD ENUM
  if (!Object.values(PaymentMethod).includes(paymentMethod)) {
    throw new Error("Invalid payment method");
  }

  // ---------------- RATE LIMIT ----------------
  checkRateLimit(userId);

  // ---------------- IDEMPOTENCY ----------------
  await checkDuplicate(razorpayPaymentId);

  // ---------------- FETCH PRODUCTS & GROUP BY STORE ----------------
  const productIds = items.map((i) => i.id);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
  });

  const productMap = new Map(products.map((p) => [p.id, p]));
  const ordersByStore = new Map();

  for (const item of items) {
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) throw new Error("Quantity must be a positive whole number");
    const product = productMap.get(item.id);

    if (!product) {
      throw new Error(`Product not found: ${item.id}`);
    }

    if (product.stock <= 0) {
      throw new Error(`${product.name} is out of stock`);
    }

    if (product.stock < item.quantity) {
      throw new Error(`Only ${product.stock} units of ${product.name} available`);
    }

    if (!ordersByStore.has(product.storeId)) {
      ordersByStore.set(product.storeId, []);
    }

    ordersByStore.get(product.storeId).push({
      ...item,
      price: product.price,
    });
  }

  let fullAmount = 0;
  let subtotal = 0;
  let discountAmount = 0;
  let shippingFee = 0;
  let isShippingFeeAdded = false;

  // Calculate cart subtotal
  for (const [, sellerItems] of ordersByStore.entries()) {
    subtotal += sellerItems.reduce(
      (acc, item) => acc + item.price * item.quantity,
      0
    );
  }

  shippingFee = calculateShippingFee(subtotal);
  const originalSubtotal = subtotal;
  subtotal = 0;

  // ---------------- EXECUTE IN ATOMIC PRISMA TRANSACTION ----------------
  const createdOrderIds = await prisma.$transaction(async (tx) => {
    const orderIds = [];

    for (const [storeId, sellerItems] of ordersByStore.entries()) {
      let total = sellerItems.reduce(
        (acc, item) => acc + item.price * item.quantity,
        0
      );

      subtotal += total;

      // Apply coupon
      if (coupon) {
        const discount = (total * coupon.discount) / 100;
        discountAmount += discount;
        total -= discount;
      }

      // Shipping (added only once to first store order)
      if (!isShippingFeeAdded) {
        total += shippingFee;
        isShippingFeeAdded = true;
      }

      total = Number(total.toFixed(2));
      fullAmount += total;

      // 1. Create Order with Razorpay IDs
      const order = await tx.order.create({
        data: {
          userId,
          storeId,
          addressId,
          total,
          paymentMethod: PaymentMethod[paymentMethod],
          isPaid,
          razorpayOrderId,
          razorpayPaymentId,
          razorpaySignature,
          paymentCapturedAt: isPaid ? new Date() : null,
          isCouponUsed: Boolean(coupon),
          coupon: coupon
            ? {
                id: coupon.id,
                code: coupon.code,
                discount: coupon.discount,
                forNewUsers: coupon.forNewUsers,
              }
            : null,
          orderItems: {
            create: sellerItems.map((item) => ({
              productId: item.id,
              quantity: item.quantity,
              price: item.price,
              hasSize: Boolean(item.hasSize),
              size: item.size || null,
            })),
          },
        },
      });

      orderIds.push(order.id);

      // 2. Decrement stock & update inStock boolean atomically
      for (const item of sellerItems) {
        const updated = await tx.product.updateMany({
          where: {id:item.id, stock:{gte:item.quantity}, inStock:true},
          data: {stock:{decrement:item.quantity}},
        });
        if (!updated.count) throw new Error("Stock changed. Please review your cart.");
        await tx.product.updateMany({where:{id:item.id,stock:0},data:{inStock:false}});
      }
    }

    // 3. Clear customer cart
    await tx.user.update({
      where: { id: userId },
      data: { cart: {} },
    });

    return orderIds;
  });

  return {
    orderIds: createdOrderIds,
    fullAmount,
    subtotal: originalSubtotal,
    discountAmount,
    shippingFee,
  };
}
