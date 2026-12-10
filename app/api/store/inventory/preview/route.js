import { importInventory } from "@/lib/inventory/syncInventory";
export function POST(request) {
  return importInventory(request, false);
}
