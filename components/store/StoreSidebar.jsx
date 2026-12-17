"use client"
import { usePathname } from "next/navigation"
import { HomeIcon, LayoutListIcon, SquarePenIcon, SquarePlusIcon, RotateCcw, Boxes, Shirt, LayoutGrid, Images } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

const StoreSidebar = ({ storeInfo }) => {
  const pathname = usePathname()

  const sidebarLinks = [
    { name: "Dashboard", href: "/store", icon: HomeIcon },
    { name: "Add Product", href: "/store/add-product", icon: SquarePlusIcon },
    { name: "Manage Product", href: "/store/manage-product", icon: SquarePenIcon },
    { name: "Categories", href: "/store/categories", icon: LayoutGrid },
    { name: "Banners", href: "/store/banners", icon: Images },
    { name: "Orders", href: "/store/orders", icon: LayoutListIcon },
    { name: "Return-Request", href: "/store/return-request", icon: RotateCcw },
    { name: "General inventory", href: "/store/inventory", icon: Boxes },
    { name: "Clothing inventory", href: "/store/inventory/clothing", icon: Shirt },
  ]

  return (
    <div className="inline-flex h-full flex-col gap-5 border-r border-[#ede6dd] bg-[#ede6dd] sm:min-w-60">
      <div className="flex flex-col gap-3 justify-center items-center pt-8 max-sm:hidden">
        <Image
          className="w-14 h-14 rounded-full shadow-md"
          src={storeInfo?.logo || "/placeholder.svg"}
          alt=""
          width={80}
          height={80}
        />
        <p className="text-[#6b5d52]">{storeInfo?.name}</p>
      </div>

      <div className="max-sm:mt-6">
        {sidebarLinks.map((link, index) => (
          <Link
            key={index}
            href={link.href}
            aria-label={link.name}
            className={`relative flex items-center gap-3 text-[#9a8978] hover:bg-[#ede6dd] p-2.5 transition ${pathname === link.href && "bg-[#ede6dd] sm:text-[#6b5d52]"}`}
          >
            <link.icon size={18} className="sm:ml-5" />
            <p className="max-sm:hidden">{link.name}</p>
            {pathname === link.href && (
              <span className="absolute bg-[#6b5d52] right-0 top-1.5 bottom-1.5 w-1 sm:w-1.5 rounded-l"></span>
            )}
          </Link>
        ))}
      </div>
    </div>
  )
}

export default StoreSidebar
