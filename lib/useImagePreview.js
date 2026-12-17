"use client";

import { useEffect, useState } from "react";

export function useImagePreview(image) {
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!(image instanceof Blob)) return;
    const url = URL.createObjectURL(image);
    setPreview({ image, url });
    return () => URL.revokeObjectURL(url);
  }, [image]);
  if (typeof image === "string") return image;
  return preview?.image === image ? preview?.url : null;
}
