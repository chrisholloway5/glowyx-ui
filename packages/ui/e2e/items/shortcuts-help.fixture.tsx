import { ShortcutsHelp, ShortcutsHelpContent, ShortcutsHelpTrigger } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const group = (title: string, count: number) => ({
  title,
  items: Array.from({ length: count }, (_, i) => ({
    keys: `f${i + 1}`,
    label: `${title} ${i + 1}`,
  })),
});

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    <input aria-label="Note" />
    <ShortcutsHelp>
      <ShortcutsHelpTrigger>Few</ShortcutsHelpTrigger>
      <ShortcutsHelpContent title="Few keys" groups={[group("One", 2)]} />
    </ShortcutsHelp>
    <ShortcutsHelp hotkey="mod+/">
      <ShortcutsHelpTrigger showOnTouch>Many</ShortcutsHelpTrigger>
      <ShortcutsHelpContent
        title="Many keys"
        groups={[group("One", 20), group("Two", 12), group("Three", 12)]}
      />
    </ShortcutsHelp>
  </main>,
);
