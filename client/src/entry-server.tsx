import React from "react";
import { renderToString } from "react-dom/server";
import Home from "./pages/Home";
import Business from "./pages/Business";

export function render(route = "/") {
  return renderToString(route === "/29-eleven" ? <Business /> : <Home />);
}
