import images from "./images.json";

export const categories = [
  "All designs",
  "Tumblers",
  "Jewelry",
  "T-shirts",
  "Gifts & more",
] as const;
export type Category = (typeof categories)[number];
export type Product = {
  id: number;
  name: string;
  category: Exclude<Category, "All designs">;
  detail: string;
  src: string;
  thumb: string;
  width: number;
  height: number;
  thumbWidth: number;
  thumbHeight: number;
};

const descriptions: Array<[number, string, Product["category"], string]> = [
  [
    2,
    "Blush shimmer tumbler",
    "Tumblers",
    "A personal message with a sparkling finish.",
  ],
  [
    24,
    "Rose-gold leaf earrings",
    "Jewelry",
    "A warm metallic accent for your everyday style.",
  ],
  [
    28,
    "Pearl-accented tumbler",
    "Tumblers",
    "Lettering, sparkle and details that make it yours.",
  ],
  [
    25,
    "Expressive graphic tee",
    "T-shirts",
    "Wear a design that speaks to you.",
  ],
  [
    15,
    "Personalized gift set",
    "Gifts & more",
    "Coordinating pieces with a name and a personal theme.",
  ],
  [
    26,
    "Birthday statement tee",
    "T-shirts",
    "A custom design to celebrate your personality.",
  ],
  [
    4,
    "Custom-name tumblers",
    "Tumblers",
    "A collection of lettering, color and themed finishes.",
  ],
  [
    22,
    "Black & red gift set",
    "Gifts & more",
    "Matching personalized accessories in a bold palette.",
  ],
  [
    1,
    "Blue & gold gift set",
    "Gifts & more",
    "Personalized accessories with a coordinating design.",
  ],
  [
    3,
    "Woodgrain-style tumbler",
    "Tumblers",
    "A woodgrain-inspired finish with a personalized name.",
  ],
  [
    5,
    "Black football tee",
    "T-shirts",
    "A bold sports-inspired graphic on black.",
  ],
  [
    6,
    "Personalized number tee",
    "T-shirts",
    "A custom name and number with a glitter accent.",
  ],
  [
    7,
    "White football tee",
    "T-shirts",
    "A sports-inspired design on a light background.",
  ],
  [
    8,
    "Red & green tumbler",
    "Tumblers",
    "A striking stripe design and matching straw.",
  ],
  [
    9,
    "Pink name tumbler",
    "Tumblers",
    "Glitter and personalized lettering in bright pink.",
  ],
  [
    10,
    "Blush graphic tumbler",
    "Tumblers",
    "A pale pink finish with a contrasting black graphic.",
  ],
  [
    11,
    "Blush name tumbler",
    "Tumblers",
    "Personalized script lettering on a soft blush finish.",
  ],
  [
    12,
    "Team-inspired graphic tee",
    "T-shirts",
    "A bold graphic with a red-and-white accent.",
  ],
  [
    13,
    "Character-inspired tumbler",
    "Tumblers",
    "A colorful illustration with a shimmering finish.",
  ],
  [
    14,
    "Football collage tumbler",
    "Tumblers",
    "A sports-inspired photo and graphic design.",
  ],
  [
    16,
    "Star-emblem tumbler",
    "Tumblers",
    "A light finish with a bold sports-inspired emblem.",
  ],
  [
    17,
    "Woodgrain tumbler detail",
    "Tumblers",
    "Another view of a personalized woodgrain-style design.",
  ],
  [
    18,
    "Gold-pattern tumbler",
    "Tumblers",
    "A repeating gold motif on a light background.",
  ],
  [
    19,
    "Player-photo tumbler",
    "Tumblers",
    "A personalized sports-themed photo design.",
  ],
  [
    20,
    "Pink glitter design detail",
    "Tumblers",
    "A close-up of a custom glitter finish.",
  ],
  [
    21,
    "Pink illustrated bottle",
    "Tumblers",
    "A bright pink bottle with a personal illustrated design.",
  ],
  [
    23,
    "Personalized keepsakes",
    "Gifts & more",
    "A colorful custom design for a meaningful occasion.",
  ],
  [
    27,
    "Team-themed keepsake",
    "Gifts & more",
    "A sports-inspired detail on a dark background.",
  ],
  [
    29,
    "Personalized celebration cup",
    "Tumblers",
    "A name and date with a sparkling finish.",
  ],
  [
    30,
    "Blue personalized tray",
    "Gifts & more",
    "A decorative tray with a bold blue finish.",
  ],
  [
    31,
    "Pearl tumbler detail",
    "Tumblers",
    "Another view of the personalized pearl-accented design.",
  ],
];

export const products: Product[] = descriptions.map(
  ([id, name, category, detail]) => {
    const image = images[String(id) as keyof typeof images];
    return { id, name, category, detail, ...image };
  }
);

export function filterProducts(category: Category, search: string) {
  const query = search.trim().toLowerCase();
  return products.filter(
    product =>
      (category === "All designs" || product.category === category) &&
      `${product.name} ${product.category} ${product.detail}`
        .toLowerCase()
        .includes(query)
  );
}
