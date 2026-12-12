"use client";

import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { categoryPhotoSources } from "@/lib/catalog/categoryPhotos";

export default function CategoryPhoto({ category, className }) {
  const { src, fallback } = categoryPhotoSources(category);
  const [failed, setFailed] = useState([]);
  const source = [src, fallback].find((url) => url && !failed.includes(url));

  if (!source) {
    return <ShoppingBag aria-hidden="true" className={className} />;
  }

  return (
    <img
      src={source}
      alt=""
      loading="lazy"
      className={className}
      onError={() => setFailed((urls) => [...urls, source])}
    />
  );
}
