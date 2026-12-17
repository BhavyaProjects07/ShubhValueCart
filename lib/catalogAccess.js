import { getSession } from "@/lib/auth";
import authAdmin from "@/middlewares/authAdmin";
import authSeller from "@/middlewares/authSeller";
import { StoreInputError } from "@/lib/storeImages";

export async function catalogAccess() {
  const session = await getSession();
  if (!session?.userId) throw new StoreInputError("Sign in to manage the catalog.", 401);
  const [admin, storeId] = await Promise.all([authAdmin(session.userId), authSeller(session.userId)]);
  if (!admin && !storeId) throw new StoreInputError("Store access required.", 403);
  return { admin, storeId };
}
