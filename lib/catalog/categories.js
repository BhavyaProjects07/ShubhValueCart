// Match current department names and the labels used by older till exports.
const groups = {
  staples:
    "Staples & Cooking|Cooking|ATTA|BESAN|DAAL|DAL|CHANA DAL|MASUR DAL|FLOUR|MEIDA|GRAIN|GRAINS|OILS|MUSTARD OIL|GHEE|RICE|SALT|SPICES|MASALAS|MASALE|SPICEE|SPICY&MASALA|PULSES|SUGAR|SUJI|RAJMA|SABUDANA|POHA|ACHAR|PICKLES|PAPAD|DRY FRUITS|SOYA BARI|VERMICELLI|OATS|SEEDS",
  snacks:
    "Snacks & Drinks|Snacks & Munchies|Snacks|SNAKES|CHIPS|NAMKEEN|NAMKIN|NAMKKEN|BISCUITS|BUISCUT|COOKIES|CHOCO BISCUTS|RUSK|TOST|CHOCOLATE|CHOCLATE|SWEETS|METHAI|CANDY|CHEWGUM|BOOMER|GEMS|MINT|MOUTH FRESHNER|ICE CREAM|CAKE|PUFFS|MACARONI|MAGGI|NOODLES|PASTA|KETCHUP|TOMATO KETCHUP|SAUCE|VEEBA VEG|SOUP|DRINKS|DRINGS|COLD DRINK|SOFT DRINK|DEW|SODA|JUICE|SHAKES|WATER|ENERGY DRINK|ENERY|THANDAI|TEA|GREEN TEA|COFFEE POWDER|BOOST",
  produce:
    "Fresh Fruits & Vegetables|Fruits & Veg|Fruits|Vegetables|Fresh Produce",
  grocery:
    "Food & Grocery|Groceries|Grocery|FOOD|FOOD ITEMS|BASIC NEEDS|DAILY NEED|DAILY NEEDS|DALY NEEDS|BUTTER|CHEESE|VINEGAR|FLAVOURS|GINGER PASTE",
  personal:
    "Beauty & Personal Care|Personal Care|Beauty|Cosmetics|BODY CARE|BODYCARE|FACE CARE|FACE CREAM|FACECREAM|FACE WASH|FACEWASH|FACE SERUM|FACE BLEACH|FACE POWDER|SKIN CARE|HAIR CARE|HAIR OIL|HAIR SHAMPOO|HAIR SERUM|HAIR CREAM|HAIR GEL|HAIR COLOUR|SHAMPOO|CONDITIONER|CONTIONER|BATH SOAP|BATH SHOP|SOAP|SOAP ITEMS|BODY WASH|BODY LOTION|BODY MILK|HAND WASH|TOOTH PASTE|TOOTHPASTE|THOOTPESTST|TOOTHBRUSH|MAKEUP|EYE MAKEUP|NAIL POLISH|PERFUME|PARFUM|DEO|FRAGNACE|GROOMING|SHAVING GEL|SHAVING ITEM|RAZOR|SUNSCREEN|VASELINE|ROSE WATERS|PADS|BEAUTY GEL|SANTOOR SHOP|SABUN|MEHDI|COMBS",
  cleaning:
    "Home & Cleaning|Home Cleaning|Homecare|Cleaning Items|HOUSE KEEPING|BATHROOM ITEMS|TOILET ITEMS|DISH WASH|DISHWASH|DISWASH LIQUID|LAUNDRY|DETERGENT BAR|DETERGENT LIQUID|DETERGENT POWDER|DITERGENT|DETERGERNT|TIDE SURF|SURF EXCEL LIQUID 1L|WASHING ITEMS|WASHING POWER|FLOOR CLEANER|PHENYLE|FINAYAL|ACID|AIR FRESHENERS|ROOM SPRAY|CAR FRESHNER|FRESHERS|BROOMS|JADU|WIPER|WIPES|CLOTH CARE",
  household:
    "Household Essentials|Household|Kitchen Items|Home & Kitchen|MOSQUITO ITEM",
  pooja: "Pooja Items|Puja Items|DHOOP|AGARBATHIE",
  baby: "Baby Care|BABY BARE|BABY PRODECT|BABY CREAM|BABY POWDER|DIPER|DIAPER",
  toys: "Toys & Kids|Kids Toys|Toys|KIDS TOY|KID TOY|CAR TOY|DRONE TOYS|GIFT",
  stationery: "Stationery|BOOKS|PENCIL|CRAYONS|SHCOOL",
  electronics: "Electronics|BULB|electric iteeeeeee|Mobiles",
  clothing:
    "Fashion|Clothing|Clothes|Apparel|Garments|CLOTH|CLOTH APRIL|CLOTH GWA|CLOTHE FEB|FROCKS|KURTA PAJAMA|LEHNGA|PANTS|BOYS SUIT|GIRLS SUIT|PARTY WEAR SUIT|KIDS SUIT|KIDS JAQURED SUIT|SWEAT SHIRT SET|QUILTED SUIT|HODIES PAJAMA|HOODIES PAJAMA|WINTER WEAR|Shirts|T-shirts|Jeans|Dresses|Kurtas|Menswear|Womenswear|Footwear",
};
const collections = [
  [
    "grocery groceries food-grocery grocery-kitchen super-saver-grocery daily-essentials",
    ["grocery", "staples", "snacks", "produce"],
  ],
  ["staples-cooking cooking", ["staples"]],
  ["snacks snacks-drinks munchies-snacks snacks-munchies", ["snacks"]],
  ["fresh-fruits-vegetables fruits-vegetables", ["produce"]],
  [
    "personal-care body-care beauty cosmetics beauty-personal-care",
    ["personal"],
  ],
  ["home-cleaning cleaning", ["cleaning"]],
  [
    "household household-essentials home-kitchen",
    ["household", "pooja", "cleaning"],
  ],
  ["pooja-items", ["pooja"]],
  [
    "household-lifestyle",
    ["household", "cleaning", "pooja", "toys", "electronics", "stationery"],
  ],
  ["household-beauty", ["household", "pooja", "personal", "cleaning"]],
  ["baby-care", ["baby"]],
  ["kids-toys toys-kids toys", ["toys"]],
  ["fashion clothing clothes apparel", ["clothing"]],
  ["electronics", ["electronics"]],
  ["stationery", ["stationery"]],
  ["kids-toys-fashion", ["toys", "clothing", "baby", "stationery"]],
];

export function slug(value) {
  return String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/&/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

const memberships = new Map();
for (const [aliases, keys] of collections) {
  const labels = new Set(
    keys.flatMap((key) => groups[key].split("|").map(slug)),
  );
  for (const alias of aliases.split(" ")) memberships.set(alias, labels);
}

// Category cards from the store's configured mobile catalogue.
const cardLabels = {
  grain:
    "Atta|Rice|Dal|Daal|Grain|Grains|Flour|Besan|Meida|Pulses|Masur Dal|Chana Dal|Rajma",
  "face-care":
    "Face Care|Face Cream|Facecream|Face Wash|Facewash|Face Serum|Face Bleach|Face Powder|Skin Care",
  detergent:
    "Detergent|Laundry|Detergent Bar|Detergent Powder|Detergent Liquid|Ditergent|Detergernt|Tide Surf|Surf Excel Liquid 1L|Washing Items|Washing Power|Cloth Care",
  masalas: "Masalas|Masale|Spices|Spicee|Spicy&Masala|Oils|Mustard Oil|Ghee",
  "hair-care":
    "Hair Care|Hair Oil|Hair Shampoo|Shampoo|Hair Colour|Hair Serum|Hair Gel|Hair Cream|Conditioner|Contioner",
  biscuits: "Biscuits|Buiscut|Cookies|Choco Biscuts|Rusk|Tost",
  "body-care":
    "Body Care|Bodycare|Bath Soap|Bath Shop|Santoor Shop|Soap|Soap Items|Sabun|Body Wash|Body Lotion|Body Milk|Hand Wash",
  chocolate: "Chocolate|Choclate|Sweets|Methai|Candy|Gems",
  "dry-fruits": "Dry Fruits|Nuts|Almonds|Cashews|Raisins",
  "cold-drink":
    "Cold Drink|Drinks|Drings|Soft Drink|Juice|Dew|Soda|Shakes|Thandai",
  toothpaste: "Toothpaste|Tooth Paste|Thootpestst|Toothbrush|Oral Care",
  bulb: "Bulb|Electronics|Electricals|Electric iteeeeeee",
  "tea-coffee": "Tea|Green Tea|Coffee|Coffee Powder",
  perfume: "Perfume|Parfum|Deo|Fragnace|Fraganc E",
  "instant-food": "Noodles|Maggi|Macaroni|Pasta|Soup",
  "dairy-breakfast": "Butter|Cheese|Milk|Curd|Paneer|Oats|Cereal|Bread|Dairy",
  staples: groups.staples,
  "ice-cream": "Ice Cream|Ice Creams",
  grooming: "Grooming|Shaving Item|Shaving Gel|Razor|Bilade|Combs",
  festive: "Pooja Items|Dhoop|Agarbathie|Gift|Festive|Party Supplies",
  kitchenware: "Kitchen Items|Kitchenware|Utensils|Cookware",
  sauces:
    "Sauce|Sauces|Ketchup|Tomato Ketchup|Veeba Veg|Spreads|Vinegar|Ginger Paste",
};
for (const [key, labels] of Object.entries(cardLabels)) {
  memberships.set(key, new Set(labels.split("|").map(slug)));
}

export function matchesCategory(product, category, configuredName) {
  const keys = [slug(category), slug(configuredName)].filter(Boolean);
  if (!keys.length || keys.includes("all")) return true;
  return [slug(product.category), slug(product.subCategory)].some((label) =>
    keys.some((key) => key === label || memberships.get(key)?.has(label)),
  );
}

export function departmentOf(product) {
  return matchesCategory(product, "clothing") ? "clothing" : "general";
}

// Keep exact database spellings in the final predicate, including punctuation and spaces.
export async function categoryWhere(db, category) {
  if (!category || slug(category) === "all") return {};
  const [pairs, config] = await Promise.all([
    db.product.groupBy({ by: ["category", "subCategory"] }),
    db.categoryConfig.findFirst({
      where: {
        slug: { equals: category, mode: "insensitive" },
        isActive: true,
      },
      select: { name: true },
    }),
  ]);
  const categories = new Set(),
    subCategories = new Set();
  for (const pair of pairs) {
    if (matchesCategory({ category: pair.category }, category, config?.name))
      categories.add(pair.category);
    if (
      matchesCategory({ subCategory: pair.subCategory }, category, config?.name)
    )
      subCategories.add(pair.subCategory);
  }
  return {
    OR: [
      { category: { in: [...categories] } },
      { subCategory: { in: [...subCategories] } },
    ],
  };
}
