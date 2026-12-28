import React from "react";
import { renderToString } from "react-dom/server";
import Home from "./pages/Home";
import Transcribe from "./pages/Transcribe";
export { applyPageMetadata } from "../../shared/pageMetadata";

export function render(path = "/") {
  return renderToString(path === "/transcribe" ? <Transcribe /> : <Home />);
}
