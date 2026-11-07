# Creative Portfolio

A responsive wine-and-white graphic-design portfolio showcasing all 41 supplied creative files. The collection includes brand identities, flyers, print and apparel, digital design, SVG artwork, converted JPEG XL previews, and the TasteSphere PDF brand book.

The gallery is organized into **Branding (4 pieces)**, **Print (27 pieces)**, and **Digital Media (10 pieces)**. All work shows labeled sections with category descriptions and counts. Visitors can filter a category, search both titles and creative disciplines, and load more work without losing the category organization. Music-cover artwork is categorized under Digital Media.

## Run and build

The project uses React, TypeScript, Express, Vite, and the pinned pnpm 10.18.0 package manager. Run `pnpm install --frozen-lockfile`, then `pnpm dev` for the full portfolio including the contact endpoint. The site listens on port 3000. Run `pnpm check` for TypeScript checks and `pnpm exec vitest run client/src/data/projects.test.ts server/contact.test.ts` for collection and contact checks. `pnpm build` produces the full production server and prerendered frontend; `pnpm start` runs them. `pnpm build:static` produces only `dist/public`, including meaningful portfolio content in the initial HTML.

## Customize

The portfolio currently uses the neutral name **Creative Portfolio** because the owner’s preferred name and public contact details have not been supplied. Update the wordmarks and brief About Me introduction in `client/src/pages/Home.tsx` and the title and sharing metadata in `client/index.html` when those details are available. The About Me copy describes the creative work shown without inventing a location, qualifications, or experience.

Artwork descriptions, titles, categories, and featured order are in `client/src/data/projects.ts`. File URLs and dimensions are in `client/src/data/assets.json`. The palette and responsive layout are in `client/src/index.css`; the primary wine color is `#571929`, paired with white and muted wine-tinted neutrals. Original artwork colors are preserved.

## Contact form

The form requires a name, valid email address, and project message of 10–3000 characters, with an optional Branding, Print, Digital Media, or Other project focus. The browser and server validate input. A successful submission sends the project owner a Manus notification containing the enquiry and the visitor’s reply address; it does not send email to the visitor. The service credentials `MANUS_API_URL` and `MANUS_API_KEY` remain server-side and are supplied by the managed project. No enquiry database or public visitor details are introduced.

Messages receive a success state only after the notification service accepts them. Failures keep the entered details and show an error. The endpoint has a bounded JSON request size, honeypot, and basic per-email and global process-local request throttles. These limits reset when the server restarts and are not shared across multiple instances. Publish the updated project to activate this contact form on the live website; saving Preview alone does not update the published version.

## Asset handling

The Manus-hosted version references durable project-storage paths. Raster artwork is re-encoded into optimized WebP thumbnails and enlarged detail views with proportions and orientation preserved. PDF and SVG sources and both original JPEG XL files remain available. Full uploaded originals have not been overwritten.

The portable delivery package includes a ready-to-host `website` directory and editable `source`. Its asset references are changed to bundled local files so it can be hosted outside Manus. The website should be served by an HTTP static web host; opening `index.html` directly as a file is not supported. For a quick local preview from `website`, run `python3 -m http.server 3000` and visit `http://localhost:3000`. Deploy the contents of `website` at the root of your hosting domain. Google Fonts requires an internet connection.

The static `website` folder can display the form but cannot deliver messages by itself. Deploy the full `source` application and supply notification-service credentials, or connect a separate form backend, for working submissions outside the managed Manus hosting. When the server is absent, the form shows an error rather than a false success.

## Destination folder

No destination folder path or upload link has been supplied. The portable ZIP is ready for download and upload to that folder. Direct folder delivery remains pending until the user provides an accessible destination.
