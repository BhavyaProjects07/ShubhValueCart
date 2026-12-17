// Previously published image URLs identify the old artwork. A new admin URL takes precedence.
const previousImages = {
  "baby-care": null,
  "biscuits": null,
  "body-care": "https://ik.imagekit.io/rsjsqdge7/products/1_86jyZ8bQk.jpeg",
  "bulb": null,
  "chocolate": null,
  "cleaning": null,
  "cold-drink": "https://m.media-amazon.com/images/I/71KdDaQW6uL.jpg",
  "dairy-breakfast": "https://ik.imagekit.io/rsjsqdge7/products/1_0VH7DDnSW.webp",
  "detergent": null,
  "dry-fruits": "https://m.media-amazon.com/images/I/41G3iZMP4xS.jpg",
  "face-care": "https://m.media-amazon.com/images/I/51Ixxq9NkkL.jpg",
  "fashion": "https://ik.imagekit.io/rsjsqdge7/products/1_iFQf-LWKk.jpg",
  "festive": null,
  "grain": "https://m.media-amazon.com/images/I/81i1K3fiNPL.jpg",
  "groceries": "https://ik.imagekit.io/rsjsqdge7/products/shopping__85_Kt5Bdi8zn.jpg",
  "grooming": "https://ik.imagekit.io/rsjsqdge7/products/1_86jyZ8bQk.jpeg",
  "hair-care": "https://ik.imagekit.io/rsjsqdge7/products/1_oauCAjpQ5.jpeg",
  "household": "https://ik.imagekit.io/rsjsqdge7/products/1_cfx8_2JN3.jpeg",
  "ice-cream": "https://m.media-amazon.com/images/I/71SSwSLYn5L.jpg",
  "instant-food": null,
  "kitchenware": "https://ik.imagekit.io/rsjsqdge7/products/1_cfx8_2JN3.jpeg",
  "masalas": null,
  "perfume": "https://ik.imagekit.io/rsjsqdge7/products/1_CWaAJRh14k.webp",
  "personal-care": "https://m.media-amazon.com/images/I/61O0JAIug7L.jpg",
  "pooja-items": null,
  "sauces": "https://m.media-amazon.com/images/I/81ZffmFqsDL.jpg",
  "snacks": null,
  "staples": "https://m.media-amazon.com/images/I/616EWhvx8mL.jpg",
  "stationery": "https://m.media-amazon.com/images/I/71NaLTCi91L.jpg",
  "tea-coffee": "https://ik.imagekit.io/rsjsqdge7/products/1_TgS2vug1-.jpeg",
  "toothpaste": "https://ik.imagekit.io/rsjsqdge7/products/1_-x-dasBC0.jpeg",
  "toys": "https://m.media-amazon.com/images/G/09/ADP/Search/AddVehicle-v1._FMpng_SY80_.png",
};

export function categoryPhotoSources({ slug, image }) {
  // An explicit removal also hides bundled artwork for this category.
  if (image === "") return { src: null, fallback: null };
  const local = Object.hasOwn(previousImages, slug) ? `/categories/${slug}.webp` : null;
  const configured = typeof image === "string" ? image.trim() : "";
  const usable = /^(?:https?:\/\/|\/(?!\/))/i.test(configured)
    && configured !== "/placeholder.svg"
    && !/^https?:\/\/share\.google\//i.test(configured);
  const src = usable && configured !== previousImages[slug] ? configured : local;
  return { src, fallback: local };
}
