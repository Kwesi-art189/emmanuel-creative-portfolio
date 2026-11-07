import { describe, expect, it } from "vitest";
import {
  projects,
  categories,
  categoryCounts,
  filterProjects,
  groupProjects,
  getProject,
} from "./projects";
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
  it("organizes every piece under Branding, Print or Digital Media", () => {
    expect(categories).toEqual([
      "All work",
      "Branding",
      "Print",
      "Digital Media",
    ]);
    expect(categoryCounts["All work"]).toBe(41);
    expect(
      categoryCounts.Branding +
        categoryCounts.Print +
        categoryCounts["Digital Media"]
    ).toBe(41);
    expect(getProject("Tastesphere.pdf").category).toBe("Branding");
    expect(getProject("BMWFINAL.jpg").category).toBe("Print");
    expect(getProject("IMG_0740.jpg").category).toBe("Print");
    expect(getProject("SPOTIFYJPEG.jpeg").category).toBe("Digital Media");
    expect(getProject("IMG_0745.jpg").category).toBe("Digital Media");
    expect(getProject("IMG_0746.jpg").category).toBe("Digital Media");
  });
  it("previews all three category sections and loads every item without duplicates", () => {
    const initial = groupProjects(projects, "All work", 9);
    expect(initial.map(group => group.name)).toEqual([
      "Branding",
      "Print",
      "Digital Media",
    ]);
    expect(initial.every(group => group.items.length === 3)).toBe(true);
    const all = groupProjects(projects, "All work", 300).flatMap(
      group => group.items
    );
    expect(all).toHaveLength(41);
    expect(new Set(all.map(project => project.filename)).size).toBe(41);
  });
  it("filters the selected category and searches retained creative disciplines", () => {
    expect(
      filterProjects("Print").every(project => project.category === "Print")
    ).toBe(true);
    expect(groupProjects(filterProjects("Print"), "Print", 9)).toHaveLength(1);
    expect(
      filterProjects("All work", "music")
        .map(project => project.filename)
        .sort()
    ).toEqual(["IMG_0745.jpg", "IMG_0746.jpg"]);
    expect(filterProjects("Branding", "Spotify")).toHaveLength(0);
    expect(filterProjects("All work", "flyers").length).toBeGreaterThan(0);
  });
});
