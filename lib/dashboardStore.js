import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import authSeller from "@/middlewares/authSeller";
import authAdmin from "@/middlewares/authAdmin";

export async function dashboardStore() {
  const session = await getSession();
  if (!session?.userId) return { status: 401 };
  const seller = await authSeller(session.userId);
  if (seller) return { storeId: seller };
  if (await authAdmin(session.userId)) {
    const store = await prisma.store.findFirst({
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    if (store) return { storeId: store.id };
  }
  return { status: 403 };
}
