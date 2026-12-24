import { notOnNpm, onNpm } from "../../content/on-npm.ts";
import { REGISTRY_URL } from "../../content/site.ts";
import { InstallCommand } from "../install-command";
import { P } from "../prose";

interface Piece {
  id: string;
  title: string;
}

/** Says so where npm doesn't have a theme's file yet. */
export function NpmNote({ item: { id, title } }: { item: Piece }) {
  return onNpm(id === "theme" ? "theme.css" : `themes/${id}.css`) ? null : <P>{notOnNpm(title)}</P>;
}

/** The CLI's line for a theme, in the words of the visitor's package manager. */
export function ThemeCommand({ item: { id } }: { item: Piece }) {
  return (
    <InstallCommand
      command={`npx shadcn@latest add ${REGISTRY_URL}/${id}.json`}
      what="the CLI command"
      choice
    />
  );
}
