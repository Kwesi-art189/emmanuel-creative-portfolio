# 29 Eleven Creative Designs business site

Create a bespoke-product website for 29 Eleven Creative Designs, LLC, using rose gold and black, the supplied product photographs, and Info.beautifulday1@gmail.com for custom-order enquiries.

## Project boundary

The current task is already bound to the earlier portfolio project, and the platform withdraws new-project initialization tools while a project is bound. Deliver the business website at `/29-eleven` and `/29-eleven/`, with its own visual identity and page metadata. Preserve the earlier portfolio at `/`, its work, biography, contact endpoint, and branding. Do not redirect or rebrand the portfolio. The business page has no link to the unrelated portfolio in its customer-facing navigation. A separately branded domain/project remains a later hosting choice.

## Implementation and structure

Use the existing React, TypeScript, Vite and static-generation pipeline. `client/src/business/` owns product metadata, uploaded image mappings, enquiry helpers and scoped styling. `client/src/pages/Business.tsx` owns the business page, category filtering, search, progressive gallery and native enlarged-photo dialog. Add routes to App and the route manifest. Extend static generation to output `dist/public/29-eleven/index.html` with meaningful initial HTML and business-only head metadata, without changing portfolio content. Use a separate business HTML template during development so Preview returns the right title and content.

Deduplicate the 46 uploads by decoded-pixel hash; the supplied collection contains 31 unique photographs. Re-encode WebP with EXIF orientation and preserved aspect ratios, upload large and small variants to public managed storage, and retain exact returned asset paths. Display product photos as examples of previous designs, not guaranteed stock. No invented prices, checkout, stock status, dispatch dates, testimonials, materials beyond user-supplied facts, or business history.

The custom-order form composes an email draft addressed to the supplied email. Clearly state that the visitor must send the email in their email app, and offer copyable enquiry text and a direct email link as fallbacks. Category/product buttons prefill the enquiry form. No credentials, payment provider, database, or email-delivery claims are needed.

## Design

**Design movement:** Editorial boutique, expressed through black ink, warm cream and restrained rose-gold detail.

**Core principles:** Product-led photography, generous asymmetric spacing, expressive serif headlines and clear practical order information.

**Color philosophy:** Black establishes a quiet backdrop for the colorful supplied products. Rose gold adds warmth to buttons, fine rules and small labels; cream makes the catalog and form easy to read.

**Layout paradigm:** An asymmetric dark hero pairs left-aligned typography with a tall jewelry photograph and a small overlapping tumbler photo. The cream collection section shifts to a practical product grid. A split dark story/process panel separates the gallery from the warm contact section.

**Signature elements:** A typographic 29 / ELEVEN wordmark, numbered process steps, and small rose-gold uppercase eyebrow labels.

**Interaction philosophy:** Links move directly to collections or enquiries. Product filters respond without navigation; the enlarged viewer preserves whole photos and supports native dialog keyboard behavior. Buttons use clear labels rather than faux commerce.

**Animation:** Small 160–220ms color, border and image-scale transitions only. Avoid entrance effects or hidden content. Disable optional transitions under reduced-motion preferences.

**Typography system:** Cormorant Garamond for display headings and Manrope for navigation, descriptions and form controls, matching fonts already loaded by the project. Font sources reviewed: https://fonts.google.com/specimen/Cormorant+Garamond and https://fonts.google.com/specimen/Manrope.

**Brand essence:** Bespoke everyday pieces and thoughtful gifts for people who want a personal design. Warm, expressive, personal.

**Brand voice:** Short, friendly and concrete. Example headline: “A little sparkle. A lot of you.” Example action: “Tell us what you have in mind.”

**Wordmark and logo:** A custom text lockup with an oversized serif 29, letterspaced ELEVEN, and CREATIVE DESIGNS, LLC beneath. Keep existing platform project logo unchanged because the portfolio remains the root website.

**Signature brand color:** Warm rose gold #C89485, paired with #151414 and #F7F2ED.

## Metadata origin decision

The current migrated project reports no attached domains. Do not borrow the earlier portfolio URL for the business canonical address or og:url; omit those tags until the actual business publication origin is configured. Use the confirmed durable public CDN photo for og:image and twitter:image: https://files.manuscdn.com/user_upload_by_module/session_file/310519664065694061/zTUEcBNpUCxYfDQC.webp.
