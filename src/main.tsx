import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/people.css";
import "./styles/menu.css";
import "./styles/selection.css";
import "./styles/checkout.css";
import "./styles/guest.css";
import "./styles/interaction.css";
import "./styles/reflow.css";
import { App } from "./ui/App";
// SafariのDynamic Typeを1emの幅で測り、OS設定の変更にも追従する。
if (CSS.supports("font", "-apple-system-body")) {
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText =
    "position:fixed;top:0;left:0;visibility:hidden;width:1em;height:0;font:-apple-system-body";
  document.body.append(probe);
  new ResizeObserver(([entry]) => {
    document.documentElement.style.setProperty(
      "--system-body",
      entry.contentRect.width + "px",
    );
  }).observe(probe);
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
