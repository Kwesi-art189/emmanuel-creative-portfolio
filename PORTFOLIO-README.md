# Creative Portfolio

A responsive wine-and-white graphic-design portfolio showcasing all 41 supplied creative files. The collection includes brand identities, flyers, print and apparel, digital design, SVG artwork, converted JPEG XL previews, and the TasteSphere PDF brand book.

The gallery is organized into **Branding (4 pieces)**, **Print (27 pieces)**, and **Digital Media (10 pieces)**. All work shows labeled sections with category descriptions and counts. Visitors can filter a category, search both titles and creative disciplines, and load more work without losing the category organization. Music-cover artwork is categorized under Digital Media.

## Run and build

The project uses React, TypeScript, Vite, and the pinned pnpm 10.18.0 package manager. Run `pnpm install --frozen-lockfile`, then `pnpm dev:static` for local development. The site listens on port 3000. Run `pnpm check` for TypeScript checks and `pnpm exec vitest run client/src/data/projects.test.ts` for collection checks. `pnpm build:static` produces `dist/public`, including meaningful prerendered portfolio content in the initial HTML.

## Customize

The portfolio currently uses the neutral name **Creative Portfolio** because the owner’s preferred name and contact details have not been supplied. Update the wordmarks and introduction in `client/src/pages/Home.tsx` and the title and sharing metadata in `client/index.html` when those details are available. No invented contact address or form submission is used.

Artwork descriptions, titles, categories, and featured order are in `client/src/data/projects.ts`. File URLs and dimensions are in `client/src/data/assets.json`. The palette and responsive layout are in `client/src/index.css`; the primary wine color is `#571929`, paired with white and muted wine-tinted neutrals. Original artwork colors are preserved.

## Asset handling

The Manus-hosted version references durable project-storage paths. Raster artwork is re-encoded into optimized WebP thumbnails and enlarged detail views with proportions and orientation preserved. PDF and SVG sources and both original JPEG XL files remain available. Full uploaded originals have not been overwritten.

The portable delivery package includes a ready-to-host `website` directory and editable `source`. Its asset references are changed to bundled local files so it can be hosted outside Manus. The website should be served by an HTTP static web host; opening `index.html` directly as a file is not supported. For a quick local preview from `website`, run `python3 -m http.server 3000` and visit `http://localhost:3000`. Deploy the contents of `website` at the root of your hosting domain. Google Fonts requires an internet connection.

## Destination folder

No destination folder path or upload link has been supplied. The portable ZIP is ready for download and upload to that folder. Direct folder delivery remains pending until the user provides an accessible destination.
