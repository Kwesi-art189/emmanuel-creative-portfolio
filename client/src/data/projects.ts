import assets from "./assets.json";

export type WorkCategory = "Branding" | "Print" | "Digital Media";
export type Category = "All work" | WorkCategory;
type Discipline =
  | "Brand identity"
  | "Flyers & posters"
  | "Print & apparel"
  | "Digital design";
export type MediaType = "image" | "svg" | "jxl" | "pdf";
export interface Project {
  filename: string;
  title: string;
  category: WorkCategory;
  discipline: string;
  description: string;
  thumb: string;
  src: string;
  original?: string;
  width: number;
  height: number;
  media: MediaType;
  background: string;
}
export const categories: Category[] = [
  "All work",
  "Branding",
  "Print",
  "Digital Media",
];

export const categoryDetails: Record<
  WorkCategory,
  { id: string; description: string }
> = {
  Branding: {
    id: "branding",
    description:
      "Logos, brand books, visual identities, and branded packaging.",
  },
  Print: {
    id: "print",
    description:
      "Flyers, posters, invitations, business cards, banners, and apparel.",
  },
  "Digital Media": {
    id: "digital-media",
    description:
      "Social campaigns, interface studies, and music-cover artwork.",
  },
};

const categoryByDiscipline: Record<Discipline, WorkCategory> = {
  "Brand identity": "Branding",
  "Flyers & posters": "Print",
  "Print & apparel": "Print",
  "Digital design": "Digital Media",
};

const categoryOverrides: Record<
  string,
  { category: WorkCategory; discipline: string }
> = {
  "IMG_0745.jpg": {
    category: "Digital Media",
    discipline: "Music & cover artwork",
  },
  "IMG_0746.jpg": {
    category: "Digital Media",
    discipline: "Music & cover artwork",
  },
};

type Info = [string, Discipline, string, string?];
const info: Record<string, Info> = {
  "Tastesphere.pdf": [
    "TasteSphere — Brand identity",
    "Brand identity",
    "A complete visual identity exploring the warmth of home-inspired food, from logo and color to typography, patterns and applications.",
    "#ece6d9",
  ],
  "allcolors.svg": [
    "TasteSphere — Logo",
    "Brand identity",
    "A playful food-brand logo with expressive lettering and botanical details.",
    "#f4eee4",
  ],
  "anitaspa.jpg": [
    "Anita Spa — Beauty campaign",
    "Flyers & posters",
    "An image-led beauty and wellness flyer with a soft, warm palette.",
    "#eee3dc",
  ],
  "massagecopy.jpg": [
    "Beauty & Massage",
    "Flyers & posters",
    "An editorial treatment for a beauty and massage promotion.",
    "#e7dad1",
  ],
  "skincaer3.jpg": [
    "Skincare — Treatment campaign",
    "Flyers & posters",
    "A skincare service campaign balancing photographic detail and clear information.",
    "#eee2da",
  ],
  "skincare2.jpg": [
    "Skincare — Beauty services",
    "Flyers & posters",
    "A beauty-services flyer with a layered photographic composition.",
    "#eee3dc",
  ],
  "Emiraldcopy.jpeg": [
    "Emirald Consult — Editorial flyer",
    "Flyers & posters",
    "A refined promotional design for consultancy services.",
    "#ded7ce",
  ],
  "JPEG.jpeg": [
    "Emirald Consult — Alternate layout",
    "Flyers & posters",
    "An alternate typographic treatment of the consultancy flyer.",
    "#ded7ce",
  ],
  "manuConsult.jpeg": [
    "Emirald Consult — Print presentation",
    "Print & apparel",
    "A printed-flyer mockup presenting the consultancy campaign.",
    "#e9ddd5",
  ],
  "BMWFINAL.jpg": [
    "BMW / Belmont — Business card",
    "Print & apparel",
    "An automotive business-card design combining a bold header and clear contact hierarchy.",
    "#ddd8d5",
  ],
  "FINALcopy.jpg": [
    "Belmont — Business card variation",
    "Print & apparel",
    "An alternate automotive business-card layout.",
    "#ddd8d5",
  ],
  "FISHcopy.jpg": [
    "Fish Palace — Promotional banner",
    "Flyers & posters",
    "A bold retail banner using a high-contrast orange and charcoal palette.",
    "#ede7de",
  ],
  "HEB2.jpeg": [
    "Poultry Palace — Opening campaign",
    "Flyers & posters",
    "An opening announcement with strong type and a striking product image.",
    "#eae6dd",
  ],
  "henBANNERcopy.jpg": [
    "Poultry Palace — Banner",
    "Print & apparel",
    "A wide-format opening campaign banner.",
    "#eae6dd",
  ],
  "FUNERAL2copy.jpeg": [
    "Memorial — Invitation design",
    "Flyers & posters",
    "A memorial invitation bringing together portrait photography and event details.",
    "#e1e9df",
  ],
  "newchuch.jpeg": [
    "Cross Over — Event poster",
    "Flyers & posters",
    "A vibrant church-event poster built around expressive display typography.",
    "#f2d5c9",
  ],
  "nk2copy.jpeg": [
    "Rave Invasion — Event poster",
    "Flyers & posters",
    "An energetic nightlife poster with distinctive photography and bold green accents.",
    "#d8deba",
  ],
  "socialmediaflyers.jpg": [
    "Ideas Made Impossible to Ignore",
    "Digital design",
    "A graphic social campaign exploring expressive illustration and typography.",
    "#efdddd",
  ],
  "classicNOVEMBERDESIGNcopy.jxl": [
    "Classic Designs — November campaign",
    "Digital design",
    "A promotional campaign artwork from the supplied Classic Designs collection.",
    "#e8e0df",
  ],
  "socialpromocopy.jxl": [
    "Social Promotion — Campaign",
    "Digital design",
    "A social promotional design from the supplied creative collection.",
    "#e8e0df",
  ],
  "SPOTIFYJPEG.jpeg": [
    "Spotify — User experience study",
    "Digital design",
    "A visual study of Spotify interface and user-experience elements.",
    "#dfe8ec",
  ],
  "WORK1.jpeg": [
    "Instagram — Interface study",
    "Digital design",
    "A visual breakdown of Instagram interface and user-experience elements.",
    "#dfe8ec",
  ],
  "Design_sans_titre_53_f3a2f660-2069-4488-9173-1af8a2504102.webp": [
    "Spotify — Interface showcase",
    "Digital design",
    "A dark interface presentation featuring Spotify mobile screen designs.",
    "#d6d9d7",
  ],
  "S1N.jpeg": [
    "Ghana — Jersey concept",
    "Print & apparel",
    "A jersey concept celebrating Ghana through color and apparel graphics.",
    "#dfe7df",
  ],
  "s2n.jpg": [
    "Ghana — Crest jersey",
    "Print & apparel",
    "An apparel concept featuring Ghana-inspired colors and a crest detail.",
    "#e6e2d5",
  ],
  "ttt.jpeg": [
    "Ghana — Jersey presentation",
    "Print & apparel",
    "A clean presentation of the Ghana-inspired jersey concept.",
    "#e7e5de",
  ],
  "IMG_0731.jpg": [
    "Events & Occasions — Media campaign",
    "Flyers & posters",
    "A promotional flyer for event coverage and digital media.",
    "#e6e3df",
  ],
  "IMG_0732.jpg": [
    "Unfaithful — Film identity",
    "Brand identity",
    "A film-title presentation with an expressive red fabric composition.",
    "#ded4d0",
  ],
  "IMG_0733.jpg": [
    "Unfaithful — Film poster",
    "Flyers & posters",
    "A cast-led promotional poster for the Unfaithful film project.",
    "#e7e3de",
  ],
  "IMG_0735.jpg": [
    "Darel Labs — Roll-up banner",
    "Print & apparel",
    "A laboratory-service identity applied to a roll-up display banner.",
    "#e4e7e7",
  ],
  "IMG_0736.jpg": [
    "Darel Labs — Business cards",
    "Print & apparel",
    "A crisp business-card application for the laboratory brand.",
    "#e7e6e0",
  ],
  "IMG_0737.jpg": [
    "Reading Sessions — Event flyer",
    "Flyers & posters",
    "A digital-event flyer combining portrait photography and an information-led layout.",
    "#dce4ef",
  ],
  "IMG_0738.jpg": [
    "Classic Designs — Studio campaign",
    "Digital design",
    "A studio-services campaign covering branding, print and creative design.",
    "#e6e0e1",
  ],
  "IMG_0739.jpg": [
    "Waky’s Yɛɛw — Cap mockup",
    "Print & apparel",
    "A food-brand identity applied to a cap.",
    "#f1e4b3",
  ],
  "IMG_0740.jpg": [
    "Waky’s Yɛɛw — Apparel",
    "Print & apparel",
    "A bold food-brand apparel concept with a wine-colored shirt.",
    "#f0e3b7",
  ],
  "IMG_0741.jpg": [
    "Waky’s Yɛɛw — Packaging",
    "Brand identity",
    "A kraft-paper bag application for the illustrated food-brand identity.",
    "#e8dece",
  ],
  "IMG_0742.jpg": [
    "Classic Designs — Billboard campaign",
    "Flyers & posters",
    "A promotional design built around expressive typography and warm orange.",
    "#f0dfcb",
  ],
  "IMG_0743.jpg": [
    "Advertise / Print — Studio promotion",
    "Digital design",
    "A typographic social promotion for creative and print services.",
    "#e8e5e3",
  ],
  "IMG_0744.jpg": [
    "Sammie Obeng — Event invitation",
    "Flyers & posters",
    "A blue-toned event invitation with a distinctive typographic hierarchy.",
    "#d8dce8",
  ],
  "IMG_0745.jpg": [
    "Waboa Me — Music artwork",
    "Flyers & posters",
    "A portrait-led music cover with gold display typography.",
    "#dfd8d0",
  ],
  "IMG_0746.jpg": [
    "Waboa Me — Reprise artwork",
    "Flyers & posters",
    "A reprise music-artwork variation with rich purple and warm stage lighting.",
    "#e3d9e4",
  ],
};

const featuredOrder = [
  "IMG_0740.jpg",
  "anitaspa.jpg",
  "Tastesphere.pdf",
  "IMG_0745.jpg",
  "manuConsult.jpeg",
  "nk2copy.jpeg",
  "IMG_0741.jpg",
  "IMG_0736.jpg",
  "socialmediaflyers.jpg",
];
export const projects: Project[] = assets
  .map(asset => {
    const [title, discipline, description, background] = info[
      asset.filename
    ] ?? [
      asset.filename.replace(/\.[^.]+$/, ""),
      "Digital design",
      "Creative artwork from the supplied portfolio.",
    ];
    const override = categoryOverrides[asset.filename];
    return {
      ...asset,
      media: asset.media as MediaType,
      title,
      category: override?.category ?? categoryByDiscipline[discipline],
      discipline: override?.discipline ?? discipline,
      description,
      background: background ?? "#eee8e4",
    };
  })
  .sort((a, b) => {
    const aIndex = featuredOrder.indexOf(a.filename);
    const bIndex = featuredOrder.indexOf(b.filename);
    return (aIndex < 0 ? 100 : aIndex) - (bIndex < 0 ? 100 : bIndex);
  });

export const getProject = (filename: string) =>
  projects.find(project => project.filename === filename)!;

export const categoryCounts: Record<Category, number> = {
  "All work": projects.length,
  Branding: projects.filter(project => project.category === "Branding").length,
  Print: projects.filter(project => project.category === "Print").length,
  "Digital Media": projects.filter(
    project => project.category === "Digital Media"
  ).length,
};

export function filterProjects(category: Category, query = "") {
  const search = query.toLowerCase().trim();
  return projects.filter(
    project =>
      (category === "All work" || project.category === category) &&
      `${project.title} ${project.category} ${project.discipline} ${project.filename}`
        .toLowerCase()
        .includes(search)
  );
}

export function groupProjects(
  items: Project[],
  category: Category,
  limit: number
) {
  const perGroup =
    category === "All work" ? Math.max(3, Math.floor(limit / 3)) : limit;
  return (categories.filter(item => item !== "All work") as WorkCategory[])
    .map(name => {
      const matching = items.filter(project => project.category === name);
      return {
        name,
        ...categoryDetails[name],
        total: matching.length,
        items: matching.slice(0, perGroup),
      };
    })
    .filter(group => group.total > 0);
}
