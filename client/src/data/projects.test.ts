import { describe, expect, it } from "vitest";
import { projects, categories, getProject } from "./projects";
import assets from "./assets.json";

describe("Portfolio collection", () => {
  it("shows every one of the 41 supplied assets once", () => {
    expect(projects).toHaveLength(41);
    expect(new Set(projects.map(project => project.filename)).size).toBe(41);
    expect(projects.map(project => project.filename).sort()).toEqual(
      assets.map(asset => asset.filename).sort()
    );
  });
  it("serves thumbnails and files from durable project storage", () => {
    for (const project of projects) {
      expect(project.thumb).toMatch(/^\/manus-storage\//);
      expect(project.src).toMatch(/^\/manus-storage\//);
      expect(project.title.length).toBeGreaterThan(4);
      expect(categories).toContain(project.category);
      expect(project.width).toBeGreaterThan(0);
      expect(project.height).toBeGreaterThan(0);
    }
  });
  it("preserves PDF, SVG and JPEG XL viewing routes", () => {
    expect(getProject("Tastesphere.pdf").media).toBe("pdf");
    expect(getProject("allcolors.svg").media).toBe("svg");
    for (const file of [
      "classicNOVEMBERDESIGNcopy.jxl",
      "socialpromocopy.jxl",
    ]) {
      expect(getProject(file).media).toBe("jxl");
      expect(getProject(file).original).toMatch(/^\/manus-storage\//);
    }
  });
  it("places the featured works first and offers meaningful categories", () => {
    expect(projects[0].filename).toBe("IMG_0740.jpg");
    for (const category of categories.filter(
      category => category !== "All work"
    )) {
      expect(projects.some(project => project.category === category)).toBe(
        true
      );
    }
  });
});
