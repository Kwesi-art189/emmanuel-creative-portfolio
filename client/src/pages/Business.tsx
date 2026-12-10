import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Mail,
  Menu,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  categories,
  filterProducts,
  products,
  type Category,
  type Product,
} from "../business/products";
import {
  businessEmail,
  enquiryText,
  enquiryUrl,
  type Enquiry,
} from "../business/enquiry";
import "../business/business.css";

const initialEnquiry: Enquiry = {
  name: "",
  email: "",
  category: "Tumblers",
  design: "",
  details: "",
};

function Wordmark() {
  return (
    <span className="be-wordmark">
      <span className="be-wordmark-number">29</span>
      <span>
        <span className="be-wordmark-name">ELEVEN</span>
        <span className="be-wordmark-sub">CREATIVE DESIGNS, LLC</span>
      </span>
    </span>
  );
}

function Photo({
  product,
  hero = false,
}: {
  product: Product;
  hero?: boolean;
}) {
  return (
    <img
      src={product.src}
      srcSet={`${product.thumb} ${product.thumbWidth}w, ${product.src} ${product.width}w`}
      sizes={
        hero
          ? "(max-width: 700px) 80vw, 40vw"
          : "(max-width: 360px) calc(100vw - 40px), (max-width: 650px) calc((100vw - 53px) / 2), (max-width: 1000px) 43vw, 23vw"
      }
      width={product.width}
      height={product.height}
      alt={product.name}
      loading={hero ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={hero ? "high" : "auto"}
    />
  );
}

export default function Business() {
  const [category, setCategory] = useState<Category>("All designs");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(8);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [enquiry, setEnquiry] = useState<Enquiry>(initialEnquiry);
  const [status, setStatus] = useState("");
  const [copyFallback, setCopyFallback] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const filtered = filterProducts(category, search);
  const selectedIndex = selected
    ? products.findIndex(product => product.id === selected.id)
    : -1;
  const tumbler = products.find(product => product.id === 2)!;
  const earrings = products.find(product => product.id === 24)!;

  useEffect(() => {
    if (!selected) return;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [selected]);

  function chooseCategory(next: Category) {
    setCategory(next);
    setLimit(8);
  }

  function requestDesign(product: Product) {
    setEnquiry(current => ({
      ...current,
      category: product.category,
      design: product.name,
    }));
    setStatus("");
    dialogRef.current?.close();
    setSelected(null);
    document.getElementById("be-contact")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
    document.getElementById("be-name")?.focus({ preventScroll: true });
  }

  function update(field: keyof Enquiry, value: string) {
    setEnquiry(current => ({ ...current, [field]: value }));
    setStatus("");
    setCopyFallback(false);
  }

  async function copyEnquiry() {
    try {
      await navigator.clipboard.writeText(enquiryText(enquiry));
      setStatus(
        "Enquiry text copied. Paste it into an email to " + businessEmail + "."
      );
      setCopyFallback(false);
    } catch {
      setCopyFallback(true);
      setStatus("Copy the text below and email it to " + businessEmail + ".");
    }
  }

  return (
    <div className="be">
      <a className="be-skip" href="#be-main">
        Skip to content
      </a>
      <div className="be-announcement">
        PERSONAL DESIGNS. THOUGHTFUL GIFTS. A LITTLE EXTRA SPARKLE.
      </div>
      <header className="be-header be-width">
        <a href="/29-eleven/" aria-label="29 Eleven Creative Designs, LLC home">
          <Wordmark />
        </a>
        <button
          className="be-menu-button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          aria-controls="be-nav"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
        <nav
          id="be-nav"
          className={menuOpen ? "be-nav be-nav-open" : "be-nav"}
          aria-label="Main navigation"
          onClick={() => setMenuOpen(false)}
        >
          <a href="#be-collection">The collection</a>
          <a href="#be-about">Our story</a>
          <a href="#be-process">How it works</a>
          <a className="be-nav-order" href="#be-contact">
            Create something personal <ArrowUpRight size={15} />
          </a>
        </nav>
      </header>
      <main id="be-main">
        <section className="be-hero be-width" aria-labelledby="be-title">
          <div className="be-hero-copy">
            <p className="be-eyebrow">
              <span /> BESPOKE PIECES, MADE PERSONAL
            </p>
            <h1 id="be-title">
              A little sparkle.
              <br />A lot of <em>you.</em>
            </h1>
            <p className="be-hero-description">
              Your favorite colors. Your own story. Bespoke tumblers, jewelry,
              T-shirts and gifts with a personal touch.
            </p>
            <div className="be-hero-actions">
              <a className="be-button be-button-rose" href="#be-collection">
                Explore the collection <ArrowRight size={18} />
              </a>
              <a className="be-text-link" href="#be-contact">
                Have an idea? Let’s create it <ArrowUpRight size={17} />
              </a>
            </div>
            <div className="be-hero-note">
              <Sparkles size={17} />
              <span>Everyday pieces. One-of-a-kind possibilities.</span>
            </div>
          </div>
          <div className="be-hero-art">
            <div className="be-hero-outline" aria-hidden="true" />
            <div className="be-hero-photo">
              <Photo product={earrings} hero />
              <span className="be-photo-label">
                A DETAIL THAT MAKES IT YOURS
              </span>
            </div>
            <div className="be-hero-small">
              <Photo product={tumbler} hero />
              <span>Made personal.</span>
            </div>
            <span className="be-hero-side">29 ELEVEN / CREATIVE DESIGNS</span>
          </div>
          <a href="#be-collection" className="be-scroll">
            <ArrowDown size={16} /> DISCOVER YOUR NEXT FAVORITE
          </a>
        </section>
        <div className="be-category-strip" aria-label="Our product categories">
          <span>Epoxy-coated stainless tumblers</span>
          <i aria-hidden="true">✦</i>
          <span>Personalized T-shirts</span>
          <i aria-hidden="true">✦</i>
          <span>Jewelry & thoughtful gifts</span>
        </div>

        <section
          id="be-collection"
          className="be-collection"
          aria-labelledby="be-collection-title"
        >
          <div className="be-width">
            <div className="be-section-heading">
              <div>
                <p className="be-eyebrow">THE DESIGN GALLERY</p>
                <h2 id="be-collection-title">
                  Find your kind of <em>personal.</em>
                </h2>
              </div>
              <p>
                Explore a few things we’ve created.
                <br />
                Then tell us what you have in mind.
              </p>
            </div>
            <div className="be-gallery-toolbar">
              <div
                className="be-filters"
                role="group"
                aria-label="Filter designs by category"
              >
                {categories.map(item => (
                  <button
                    key={item}
                    className={
                      item === category
                        ? "be-filter be-filter-active"
                        : "be-filter"
                    }
                    aria-pressed={item === category}
                    onClick={() => chooseCategory(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <label className="be-search">
                <Search size={17} />
                <span className="sr-only">Search designs</span>
                <input
                  type="search"
                  value={search}
                  placeholder="Find a design"
                  onChange={event => {
                    setSearch(event.target.value);
                    setLimit(8);
                  }}
                />
              </label>
            </div>
            <p className="be-gallery-count" aria-live="polite">
              {filtered.length}{" "}
              {filtered.length === 1 ? "design photo" : "design photos"}
              {category !== "All designs"
                ? ` · ${category}`
                : " · a little inspiration for your next custom piece"}
            </p>
            <div className="be-product-grid">
              {filtered.slice(0, limit).map(product => (
                <article className="be-product" key={product.id}>
                  <button
                    className="be-product-image"
                    onClick={() => setSelected(product)}
                    aria-label={`View ${product.name}`}
                  >
                    <Photo product={product} />
                    <span className="be-product-zoom">
                      <ArrowUpRight size={18} />
                      <span className="sr-only">Enlarge photo</span>
                    </span>
                  </button>
                  <p className="be-product-category">{product.category}</p>
                  <div className="be-product-title">
                    <h3>
                      <button onClick={() => setSelected(product)}>
                        {product.name}
                      </button>
                    </h3>
                    <button
                      aria-label={`Enquire about ${product.name}`}
                      onClick={() => requestDesign(product)}
                    >
                      <ArrowUpRight size={20} />
                    </button>
                  </div>
                  <p className="be-product-detail">{product.detail}</p>
                </article>
              ))}
            </div>
            {filtered.length === 0 && (
              <div className="be-empty">
                <p>No designs match that search.</p>
                <button
                  className="be-button be-button-outline"
                  onClick={() => {
                    setSearch("");
                    chooseCategory("All designs");
                  }}
                >
                  Show all designs <ArrowRight size={17} />
                </button>
              </div>
            )}
            {filtered.length > limit && (
              <div className="be-more">
                <button
                  className="be-button be-button-outline"
                  onClick={() => setLimit(current => current + 8)}
                >
                  See more designs <ArrowDown size={17} />
                </button>
              </div>
            )}
            <p className="be-gallery-note">
              Gallery photos show previous custom designs. Prices, design
              options and timelines are confirmed by email.
            </p>
          </div>
        </section>

        <section
          id="be-about"
          className="be-about be-width"
          aria-labelledby="be-about-title"
        >
          <div className="be-about-art">
            <Photo product={products.find(product => product.id === 28)!} />
            <div className="be-about-caption">
              <span>YOUR STYLE. YOUR DETAILS.</span>
              <Sparkles size={20} />
            </div>
          </div>
          <div className="be-about-copy">
            <p className="be-eyebrow">THE HEART OF 29 ELEVEN</p>
            <h2 id="be-about-title">
              It’s the personal
              <br />
              touch that <em>counts.</em>
            </h2>
            <p>
              At 29 Eleven Creative Designs, LLC, we create bespoke items around
              the details that matter to you. A name, a favorite color or a
              meaningful design can turn an everyday item into something
              personal.
            </p>
            <p>
              Our collection includes epoxy-coated stainless tumblers, jewelry,
              T-shirts and other custom pieces. Whether it’s for you or a gift
              for someone else, your idea is the place to start.
            </p>
            <a className="be-text-link" href="#be-contact">
              Tell us your idea <ArrowUpRight size={18} />
            </a>
          </div>
        </section>
        <section
          id="be-process"
          className="be-process"
          aria-labelledby="be-process-title"
        >
          <div className="be-width">
            <div className="be-section-heading">
              <div>
                <p className="be-eyebrow">
                  FROM YOUR IDEA TO SOMETHING PERSONAL
                </p>
                <h2 id="be-process-title">
                  Let’s make it <em>yours.</em>
                </h2>
              </div>
              <a className="be-text-link" href="#be-contact">
                Start a custom enquiry <ArrowUpRight size={17} />
              </a>
            </div>
            <div className="be-steps">
              <article>
                <span className="be-step-number">01</span>
                <h3>Share your idea</h3>
                <p>
                  Tell us the item, colors and personal details you have in
                  mind. A gallery design can be your starting point.
                </p>
              </article>
              <article>
                <span className="be-step-number">02</span>
                <h3>Talk through the details</h3>
                <p>
                  Enquire by email about design options, pricing and your
                  preferred date before placing an order.
                </p>
              </article>
              <article>
                <span className="be-step-number">03</span>
                <h3>Make it personal</h3>
                <p>
                  Once the details are agreed, your custom piece can be created
                  around the design you choose.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section
          id="be-contact"
          className="be-contact"
          aria-labelledby="be-contact-title"
        >
          <div className="be-contact-layout be-width">
            <div className="be-contact-copy">
              <p className="be-eyebrow">SOMETHING SPECIAL STARTS HERE</p>
              <h2 id="be-contact-title">
                What do you
                <br />
                have in <em>mind?</em>
              </h2>
              <p>
                A gift, a celebration, or something just for you. Share your
                idea and let’s talk about the details.
              </p>
              <a className="be-email" href={`mailto:${businessEmail}`}>
                <Mail size={20} />
                <span>{businessEmail}</span>
              </a>
              <p className="be-contact-small">
                Prefer to write directly? Send us an email with the item, your
                design idea and any date you have in mind.
              </p>
            </div>
            <form
              className="be-form"
              onSubmit={event => {
                event.preventDefault();
                if (!enquiry.name.trim() || enquiry.details.trim().length < 5) {
                  setStatus(
                    "Please add your name and at least five characters describing your idea."
                  );
                  return;
                }
                setStatus(
                  "Your email app should open with a draft. Send it there to submit your enquiry, or use Copy enquiry text below."
                );
                window.location.href = enquiryUrl(enquiry);
              }}
            >
              <div className="be-form-row">
                <label htmlFor="be-name">
                  Your name *
                  <input
                    id="be-name"
                    name="name"
                    autoComplete="name"
                    placeholder="Your name"
                    required
                    maxLength={100}
                    value={enquiry.name}
                    onChange={event => update("name", event.target.value)}
                  />
                </label>
                <label htmlFor="be-email">
                  Email address *
                  <input
                    id="be-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                    maxLength={254}
                    value={enquiry.email}
                    onChange={event => update("email", event.target.value)}
                  />
                </label>
              </div>
              <label htmlFor="be-category">
                What would you like to create?
                <select
                  id="be-category"
                  name="category"
                  value={enquiry.category}
                  onChange={event => update("category", event.target.value)}
                >
                  {categories.slice(1).map(item => (
                    <option key={item}>{item}</option>
                  ))}
                  <option>Something else</option>
                </select>
              </label>
              {enquiry.design && (
                <div className="be-inspiration">
                  <Check size={16} />
                  <span>Inspired by: {enquiry.design}</span>
                  <button
                    type="button"
                    aria-label="Remove selected gallery inspiration"
                    onClick={() => update("design", "")}
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
              <label htmlFor="be-details">
                Tell us about your idea *
                <textarea
                  id="be-details"
                  name="details"
                  rows={4}
                  placeholder="Colors, names, occasion, quantity, your preferred date…"
                  required
                  minLength={5}
                  maxLength={1600}
                  value={enquiry.details}
                  onChange={event => update("details", event.target.value)}
                />
              </label>
              <p className="be-form-note">
                This form opens an email draft. Please send it in your email app
                to submit your enquiry.
              </p>
              <button className="be-button be-button-dark" type="submit">
                Open email draft <ArrowUpRight size={18} />
              </button>
              <button className="be-copy" type="button" onClick={copyEnquiry}>
                Copy enquiry text instead
              </button>
              <p className="be-form-status" role="status">
                {status}
              </p>
              {copyFallback && (
                <label htmlFor="be-copy-text">
                  Your enquiry text
                  <textarea
                    id="be-copy-text"
                    readOnly
                    rows={8}
                    value={enquiryText(enquiry)}
                    onFocus={event => event.target.select()}
                  />
                </label>
              )}
            </form>
          </div>
        </section>
      </main>
      <footer className="be-footer">
        <div className="be-width">
          <div className="be-footer-top">
            <a
              href="/29-eleven/"
              aria-label="29 Eleven Creative Designs, LLC home"
            >
              <Wordmark />
            </a>
            <p>
              Bespoke pieces.
              <br />
              <span>A personal touch, every time.</span>
            </p>
            <a className="be-text-link" href="#be-contact">
              Let’s create something <ArrowUpRight size={17} />
            </a>
          </div>
          <div className="be-footer-bottom">
            <p>
              © {new Date().getFullYear()} 29 Eleven Creative Designs, LLC.
            </p>
            <a href={`mailto:${businessEmail}`}>
              Email us <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
      </footer>
      <dialog
        ref={dialogRef}
        className="be-dialog"
        aria-labelledby="be-viewer-title"
        aria-describedby="be-viewer-description"
        onClose={() => setSelected(null)}
        onClick={event => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onKeyDown={event => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            setSelected(
              products[
                (selectedIndex +
                  (event.key === "ArrowRight" ? 1 : -1) +
                  products.length) %
                  products.length
              ]
            );
          }
        }}
      >
        {selected && (
          <>
            <button
              className="be-dialog-close"
              aria-label="Close enlarged photo"
              onClick={() => dialogRef.current?.close()}
              autoFocus
            >
              <X size={25} />
            </button>
            <div className="be-dialog-layout">
              <div className="be-dialog-image">
                <img
                  src={selected.src}
                  alt={selected.name}
                  width={selected.width}
                  height={selected.height}
                />
                <button
                  className="be-viewer-prev"
                  aria-label="Previous design"
                  onClick={() =>
                    setSelected(
                      products[
                        (selectedIndex - 1 + products.length) % products.length
                      ]
                    )
                  }
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  className="be-viewer-next"
                  aria-label="Next design"
                  onClick={() =>
                    setSelected(products[(selectedIndex + 1) % products.length])
                  }
                >
                  <ChevronRight size={24} />
                </button>
              </div>
              <div className="be-dialog-copy">
                <p className="be-eyebrow">{selected.category}</p>
                <h2 id="be-viewer-title">{selected.name}</h2>
                <p id="be-viewer-description">{selected.detail}</p>
                <p className="be-dialog-note">
                  A previous custom design, shared for inspiration. Enquire
                  about creating something personal to you.
                </p>
                <button
                  className="be-button be-button-rose"
                  onClick={() => requestDesign(selected)}
                >
                  Enquire about a similar design <ArrowUpRight size={17} />
                </button>
                <p className="be-viewer-count" aria-live="polite">
                  Photo {selectedIndex + 1} of {products.length}
                </p>
              </div>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
