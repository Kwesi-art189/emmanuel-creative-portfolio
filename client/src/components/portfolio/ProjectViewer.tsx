import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  FileText,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { Project } from "@/data/projects";

interface Props {
  project: Project | null;
  projects: Project[];
  onClose: () => void;
  onChange: (project: Project) => void;
}

export default function ProjectViewer({
  project,
  projects,
  onClose,
  onChange,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const artworkRegion = useRef<HTMLDivElement>(null);
  const [zoomed, setZoomed] = useState(false);
  const [failed, setFailed] = useState(false);
  const index = project
    ? projects.findIndex(item => item.filename === project.filename)
    : -1;

  useEffect(() => {
    setZoomed(false);
    setFailed(false);
    if (project) {
      dialog.current?.showModal();
      document.body.style.overflow = "hidden";
    } else {
      dialog.current?.close();
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [project]);

  useEffect(() => {
    if (zoomed) artworkRegion.current?.focus({ preventScroll: true });
  }, [zoomed]);

  const change = (direction: number) => {
    if (projects.length)
      onChange(
        projects[(index + direction + projects.length) % projects.length]
      );
  };

  return (
    <dialog
      ref={dialog}
      className="project-dialog"
      onCancel={onClose}
      aria-labelledby="viewer-title"
      onKeyDown={event => {
        if (zoomed) return;
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          change(-1);
        }
        if (event.key === "ArrowRight") {
          event.preventDefault();
          change(1);
        }
      }}
      onClick={event => {
        if (event.target === dialog.current) onClose();
      }}
    >
      {project && (
        <div className="viewer-shell">
          <header className="viewer-header">
            <div>
              <span className="eyebrow">{project.category}</span>
              <h2 id="viewer-title">{project.title}</h2>
            </div>
            <button
              className="icon-button close-viewer"
              aria-label="Close artwork viewer"
              onClick={onClose}
            >
              <X size={23} />
            </button>
          </header>
          <div
            ref={artworkRegion}
            className={`viewer-art ${zoomed ? "is-zoomed" : ""}`}
            style={{ background: project.background }}
            tabIndex={zoomed ? 0 : undefined}
            role={zoomed ? "region" : undefined}
            aria-label={
              zoomed
                ? "Zoomed artwork. Scroll or use arrow keys to inspect."
                : undefined
            }
          >
            {project.media === "pdf" ? (
              <div className="pdf-view">
                <iframe
                  title="TasteSphere brand identity document"
                  src={`${project.src}#toolbar=1&view=FitH`}
                />
                <p>
                  <FileText size={16} /> PDF not displaying?{" "}
                  <a
                    href={project.src}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open the document <ArrowUpRight size={15} />
                  </a>
                </p>
              </div>
            ) : failed ? (
              <p className="image-error">
                The preview could not load.{" "}
                <a href={project.src} target="_blank" rel="noopener noreferrer">
                  Open artwork directly
                </a>
                .
              </p>
            ) : (
              <img
                src={project.src}
                alt={project.title}
                onError={() => setFailed(true)}
              />
            )}
          </div>
          <div className="viewer-info">
            <p>{project.description}</p>
            <span className="file-label">{project.filename}</span>
          </div>
          <footer className="viewer-footer">
            <div className="viewer-pagination">
              <button
                className="icon-button"
                aria-label="Previous artwork"
                onClick={() => change(-1)}
              >
                <ArrowLeft size={20} />
              </button>
              <span>
                {String(index + 1).padStart(2, "0")} / {projects.length}
              </span>
              <button
                className="icon-button"
                aria-label="Next artwork"
                onClick={() => change(1)}
              >
                <ArrowRight size={20} />
              </button>
            </div>
            <div className="viewer-tools">
              {project.media !== "pdf" && (
                <button
                  className="text-button"
                  aria-label={zoomed ? "Fit artwork" : "Zoom in"}
                  onClick={() => setZoomed(!zoomed)}
                >
                  {zoomed ? <ZoomOut size={17} /> : <ZoomIn size={17} />}
                  {zoomed ? "Fit artwork" : "Zoom in"}
                </button>
              )}
              <a
                className="text-button"
                href={project.original ?? project.src}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open {project.media === "pdf" ? "PDF" : "file"}{" "}
                <ArrowUpRight size={17} />
              </a>
            </div>
          </footer>
        </div>
      )}
    </dialog>
  );
}
