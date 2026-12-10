import Image from "next/image";
import Link from "next/link";

export default function ClothingCollection({ products }) {
  return (
    <section
      aria-label="Clothing collection"
      className="mx-auto my-4 max-w-7xl rounded-2xl bg-[#f6f0e8] px-4 py-5 text-stone-900 lg:my-8 lg:p-7"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold lg:text-3xl">Clothing</h2>
        <Link
          className="rounded-full bg-stone-900 px-4 py-2 text-sm font-semibold text-white"
          href="/shop?category=clothing"
        >
          Shop clothing →
        </Link>
      </div>
      {!!products?.length && (
        <div className="mt-4 grid grid-flow-col auto-cols-[42%] gap-3 overflow-x-auto sm:auto-cols-[24%] lg:grid-flow-row lg:grid-cols-6">
          {products.map((p) => (
            <Link
              key={p.id}
              href={"/product/" + p.id}
              className="rounded-xl bg-white p-2"
            >
              {p.images?.[0] && (
                <Image
                  width={240}
                  height={240}
                  className="aspect-square w-full rounded-lg object-contain"
                  src={p.images[0]}
                  loading="lazy"
                  alt=""
                />
              )}
              <span className="mt-2 block text-sm font-semibold">{p.name}</span>
              <span className="text-sm">₹{p.price}</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
