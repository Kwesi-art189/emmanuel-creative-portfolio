import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Menu,
  Search,
  X,
} from "lucide-react";
import {
  categories,
  categoryCounts,
  filterProjects,
  groupProjects,
  getProject,
  projects,
  type Category,
  type Project,
} from "@/data/projects";
import ProjectViewer from "@/components/portfolio/ProjectViewer";
import ContactForm from "@/components/portfolio/ContactForm";

const icon = "/manus-storage/async-images/i5mCFypMpmz4yXsAqvL0Yw/image-1.webp";

function ArtworkCard({
  project,
  onOpen,
  index,
}: {
  project: Project;
  onOpen: (project: Project) => void;
  index: number;
}) {
  return (
    <article className="artwork-card">
      <button
        className="artwork-image"
        style={{ backgroundColor: project.background }}
        onClick={() => onOpen(project)}
        aria-label={`View ${project.title}`}
      >
        <img
          src={project.thumb}
          alt={project.title}
          loading="lazy"
          decoding="async"
          width={project.width}
          height={project.height}
        />
        {project.media === "pdf" && (
          <span className="media-badge">BRAND BOOK · PDF</span>
        )}
        <span className="artwork-open" aria-hidden="true">
          <ArrowUpRight size={22} />
        </span>
      </button>
      <div className="artwork-caption">
        <div>
          <span className="project-category">
            {project.category} / {project.discipline}
          </span>
          <h4>
            <button onClick={() => onOpen(project)}>
              {project.title.replace(/ — /g, " / ")}
            </button>
          </h4>
        </div>
        <span className="artwork-number">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>
    </article>
  );
}

export default function Home() {
  const [category, setCategory] = useState<Category>("All work");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(9);
  const [selected, setSelected] = useState<Project | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const filtered = useMemo(
    () => filterProjects(category, query),
    [category, query]
  );
  const groups = useMemo(
    () => groupProjects(filtered, category, limit),
    [filtered, category, limit]
  );
  const visibleCount = groups.reduce(
    (count, group) => count + group.items.length,
    0
  );
  const shirt = getProject("IMG_0740.jpg");
  const beauty = getProject("anitaspa.jpg");
  const taste = getProject("Tastesphere.pdf");

  const chooseCategory = (next: Category) => {
    setCategory(next);
    setLimit(9);
  };

  return (
    <>
      <a className="skip-link" href="#work">
        Skip to portfolio
      </a>
      <section className="intro" id="top">
        <header className="site-header page-width">
          <a
            className="wordmark"
            href="#top"
            aria-label="Creative Portfolio home"
          >
            <span className="wordmark-symbol" aria-hidden="true">
              ✳
            </span>
            <span>
              CREATIVE<span className="wordmark-bottom">PORTFOLIO</span>
            </span>
          </a>
          <nav
            id="mobile-menu"
            className={menuOpen ? "main-nav is-open" : "main-nav"}
            aria-label="Main navigation"
          >
            <a
              className="nav-work"
              href="#work"
              onClick={() => setMenuOpen(false)}
            >
              Selected work <span>({projects.length})</span>
            </a>
            <a href="#about" onClick={() => setMenuOpen(false)}>
              About Me
            </a>
            <a href="/transcribe" onClick={() => setMenuOpen(false)}>
              Speech to text
            </a>
            <a
              className="nav-cta"
              href="#contact"
              onClick={() => setMenuOpen(false)}
            >
              Let’s talk <ArrowUpRight size={16} />
            </a>
          </nav>
          <button
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </header>
        <main className="hero page-width">
          <div className="hero-copy">
            <span className="eyebrow hero-eyebrow">
              <span className="tiny-line" /> A COLLECTION OF CREATIVE WORK
            </span>
            <h1>
              Design that
              <br />
              makes its
              <br />
              <em>mark.</em>
              <span className="hero-star" aria-hidden="true">
                ✳
              </span>
            </h1>
            <p>
              From the first idea to the final detail.
              <br />
              Brand identities, striking visuals, and designs
              <br className="desktop-break" /> that turn a little attention into
              a lasting impression.
            </p>
            <a className="primary-button" href="#work">
              Explore my work <ArrowDown size={18} />
            </a>
          </div>
          <div className="hero-art" aria-label="Featured portfolio artwork">
            <span className="hero-art-label">A FEW SELECTED PIECES</span>
            <button
              className="hero-piece hero-shirt"
              onClick={() => setSelected(shirt)}
              aria-label="View food-brand apparel project"
            >
              <img
                src={shirt?.thumb}
                alt="Wine-colored food-brand T-shirt design on a yellow background"
                fetchPriority="high"
              />
              <span>
                BRAND IN THE EVERYDAY <ArrowUpRight size={15} />
              </span>
            </button>
            <button
              className="hero-piece hero-beauty"
              onClick={() => setSelected(beauty)}
              aria-label="View beauty campaign"
            >
              <img
                src={beauty?.thumb}
                alt="Beauty and spa campaign flyer"
                fetchPriority="high"
              />
              <span>
                A SOFTER SIDE OF DESIGN <ArrowUpRight size={15} />
              </span>
            </button>
            <span className="hero-art-note">
              Different stories.
              <br />
              <em>One creative eye.</em>
            </span>
            <span className="hero-doodle" aria-hidden="true">
              ↳
            </span>
          </div>
        </main>
        <div className="hero-bottom page-width">
          <span>
            BRANDING <i /> PRINT <i /> DIGITAL MEDIA
          </span>
          <a href="#work">
            SCROLL TO DISCOVER <ArrowDown size={14} />
          </a>
        </div>
      </section>

      <section
        className="work-section page-width"
        id="work"
        aria-labelledby="work-heading"
      >
        <div className="section-heading">
          <div>
            <span className="eyebrow">01 / THE COLLECTION</span>
            <h2 id="work-heading">
              Ideas, brought
              <br />
              <em>to life.</em>
            </h2>
          </div>
          <div className="section-intro">
            <p>
              A selection of identities, campaigns, and
              <br className="desktop-break" /> everyday things made a little
              more memorable.
            </p>
            <span>{projects.length} PIECES. MANY POSSIBILITIES.</span>
          </div>
        </div>
        <div className="gallery-toolbar">
          <div
            className="category-tabs"
            role="group"
            aria-label="Filter work by category"
          >
            {categories.map(item => (
              <button
                key={item}
                className={
                  category === item ? "category-tab active" : "category-tab"
                }
                aria-pressed={category === item}
                aria-controls="portfolio-collection"
                onClick={() => chooseCategory(item)}
              >
                {item}
                <sup>{categoryCounts[item]}</sup>
              </button>
            ))}
          </div>
          <button
            className={`search-toggle ${searchOpen ? "active" : ""}`}
            aria-label={searchOpen ? "Hide search" : "Search portfolio"}
            aria-expanded={searchOpen}
            onClick={() => {
              setSearchOpen(!searchOpen);
              if (searchOpen) setQuery("");
            }}
          >
            <Search size={19} />
          </button>
        </div>
        {searchOpen && (
          <div className="search-field">
            <Search size={18} />
            <input
              autoFocus
              type="search"
              value={query}
              placeholder="Search projects, brands, or filenames…"
              aria-label="Search portfolio projects"
              onChange={event => {
                setQuery(event.target.value);
                setLimit(9);
              }}
            />
            <button
              aria-label="Clear search"
              className="icon-button"
              onClick={() => setQuery("")}
            >
              <X size={18} />
            </button>
          </div>
        )}
        <p className="sr-only" aria-live="polite">
          Showing {visibleCount} of {filtered.length} projects
        </p>
        <div id="portfolio-collection">
          {groups.map(group => (
            <section
              key={group.name}
              className="portfolio-group"
              aria-labelledby={`category-${group.id}`}
            >
              <div className="portfolio-group-heading">
                <div>
                  <h3 id={`category-${group.id}`}>
                    {group.name} <span>({group.total})</span>
                  </h3>
                  <p>{group.description}</p>
                </div>
                <span className="group-progress">
                  {group.items.length} of {group.total} pieces
                </span>
              </div>
              <div className="portfolio-grid">
                {group.items.map((project, index) => (
                  <ArtworkCard
                    key={project.filename}
                    project={project}
                    onOpen={setSelected}
                    index={index}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
        {!filtered.length && (
          <div className="empty-state">
            <h3>No matching pieces.</h3>
            <p>Try another search or explore the full collection.</p>
            <button
              className="outline-button"
              onClick={() => {
                setQuery("");
                chooseCategory("All work");
              }}
            >
              See all work <ArrowRight size={17} />
            </button>
          </div>
        )}
        {filtered.length > visibleCount && (
          <div className="load-more">
            <span>THERE’S MORE TO THE STORY</span>
            <button
              className="outline-button"
              onClick={() => setLimit(limit + 12)}
            >
              View more work <ChevronDown size={18} />
            </button>
            <p>
              {visibleCount} of {filtered.length} pieces
            </p>
          </div>
        )}
      </section>

      <section className="brand-book-section" id="brand-book">
        <div className="brand-book-inner page-width">
          <button
            className="brand-book-art"
            onClick={() => setSelected(taste)}
            aria-label="View TasteSphere brand identity PDF"
          >
            <img
              src={taste?.thumb}
              alt="TasteSphere brand identity document cover"
              loading="lazy"
            />
            <span className="brand-book-file">
              17 PAGES / BRAND IDENTITY <ArrowUpRight size={19} />
            </span>
          </button>
          <div className="brand-book-copy">
            <span className="eyebrow">02 / BEYOND THE LOGO</span>
            <h2>
              A whole world.
              <br />
              <em>Not just a mark.</em>
            </h2>
            <p>
              TasteSphere brings the warmth of home-inspired food into a
              complete visual language. A look inside the logo, colors,
              typography, patterns, and the details that bring a brand together.
            </p>
            <button
              className="underlined-link"
              onClick={() => setSelected(taste)}
            >
              Explore the brand book <ArrowUpRight size={19} />
            </button>
          </div>
        </div>
      </section>

      <section
        className="about-section page-width"
        id="about"
        aria-labelledby="about-heading"
      >
        <div className="about-label">
          <span className="eyebrow">03 / ABOUT ME</span>
          <img src={icon} alt="" className="about-mark" loading="lazy" />
        </div>
        <div className="about-main">
          <h2 id="about-heading">
            A creative eye.
            <br />
            <em>A thoughtful approach.</em>
          </h2>
          <p>
            I’m a freelance graphic and digital designer creating thoughtful
            visuals that help brands communicate clearly and make a lasting
            impression. My work spans brand identity, print design, social media
            graphics, and digital interfaces—bringing a consistent creative
            approach to every touchpoint.
          </p>
          <p>
            I combine purposeful typography, expressive color, and clear visual
            storytelling to turn ideas into designs that are both distinctive
            and practical. Whether you’re building a new brand or refreshing an
            existing one, my focus is on understanding your goals and creating
            work that reflects your identity and connects with your audience.
          </p>
          <div className="about-focus">
            <span>Branding</span>
            <span>Print</span>
            <span>Digital Media</span>
          </div>
          <a className="underlined-link" href="#contact">
            Let’s bring your next idea to life. <ArrowUpRight size={18} />
          </a>
        </div>
      </section>

      <ContactForm />

      <footer className="site-footer">
        <div className="footer-top page-width">
          <span className="eyebrow">GOOD IDEAS DESERVE GOOD DESIGN.</span>
          <div>
            <h2>
              Make an
              <br />
              <em>impression.</em>
            </h2>
            <a
              href="#contact"
              className="footer-circle"
              aria-label="Contact the designer"
            >
              <ArrowUpRight size={35} />
            </a>
          </div>
        </div>
        <div className="footer-bottom page-width">
          <a className="wordmark footer-wordmark" href="#top">
            <span className="wordmark-symbol" aria-hidden="true">
              ✳
            </span>
            <span>
              CREATIVE<span className="wordmark-bottom">PORTFOLIO</span>
            </span>
          </a>
          <span>CREATIVE DESIGN PORTFOLIO</span>
          <a href="#top">
            Back to top <ArrowUpRight size={15} />
          </a>
        </div>
      </footer>
      <ProjectViewer
        project={selected}
        projects={
          filtered.length && filtered.includes(selected!) ? filtered : projects
        }
        onClose={() => setSelected(null)}
        onChange={setSelected}
      />
    </>
  );
}
