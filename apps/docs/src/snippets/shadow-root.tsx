import styles from "glowyx-ui/styles.css?inline";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

export function mount(host: HTMLElement, widget: ReactNode) {
  const root = host.attachShadow({ mode: "open" });
  createRoot(root).render(
    <>
      <style>{styles}</style>
      {widget}
    </>,
  );
}
