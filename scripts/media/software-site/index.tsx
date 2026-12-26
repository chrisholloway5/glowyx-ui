/**
 * The screens of the product that the template Software Product shows, in the real components:
 * `node scripts/media/template.ts software-site` takes their pictures. `data-screen` says which one, and a
 * window narrower than a tablet gets the part of it that a phone would show.
 */
import { ThemeProvider } from "glowyx-ui";
import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { look } from "../../../templates/software-site/content/look.ts";
import "./styles.css";
import { Board } from "./board.tsx";
import { Calendar } from "./calendar.tsx";
import { Change } from "./change.tsx";
import { Checklist } from "./checklist.tsx";
import { Job } from "./job.tsx";
import { Places } from "./places.tsx";
import { Report } from "./report.tsx";
import { Things } from "./things.tsx";

const screens: Record<string, ComponentType<{ narrow: boolean }>> = {
  board: Board,
  calendar: Calendar,
  change: Change,
  checklist: Checklist,
  job: Job,
  places: Places,
  report: Report,
  things: Things,
};

const root = document.querySelector<HTMLElement>("#root");
const Screen = screens[root?.dataset.screen ?? ""];
if (!Screen || !root) throw new Error(`there is no screen "${root?.dataset.screen}"`);
createRoot(root).render(
  <ThemeProvider defaultSettings={look}>
    <Screen narrow={innerWidth < 600} />
  </ThemeProvider>,
);
