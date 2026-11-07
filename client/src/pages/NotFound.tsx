import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);
    document.title = "Page Not Found — Creative Portfolio";
    if (window.location.pathname.replace(/\/$/, "") !== "/404")
      window.location.replace("/404");
    return () => robots.remove();
  }, []);

  return (
    <main className="not-found">
      <span className="eyebrow">404 / AN EMPTY CANVAS</span>
      <h1>
        This piece
        <br />
        <em>isn’t here.</em>
      </h1>
      <p>
        The page you’re looking for doesn’t exist. There’s plenty more in the
        collection.
      </p>
      <a className="primary-button" href="/">
        <ArrowLeft size={17} /> Back to the portfolio
      </a>
    </main>
  );
}
