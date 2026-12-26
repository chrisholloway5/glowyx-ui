"use client";

import {
  CommandPalette,
  CommandPaletteContent,
  CommandPalettePage,
  CommandPaletteTrigger,
} from "glowyx-ui";
import { useState } from "react";

const commands: { label: string; page?: string }[] = [
  { label: "Change the paper…", page: "paper" },
  { label: "Change the language…", page: "language" },
  { label: "Print" },
];
const papers = [{ label: "Plain" }, { label: "Lined" }, { label: "Squared" }, { label: "Dotted" }];
const languages = [{ label: "English" }, { label: "Français" }, { label: "Cymraeg" }];

export default function CommandPalettePages() {
  const [paper, setPaper] = useState("Plain");
  const [language, setLanguage] = useState("English");
  return (
    <div className="flex flex-col items-center gap-3">
      <CommandPalette>
        <CommandPaletteTrigger variant="button">Commands</CommandPaletteTrigger>
        <CommandPaletteContent
          items={commands}
          itemToPage={(command) => command.page}
          pages={
            <>
              <CommandPalettePage
                value="paper"
                title="Paper"
                items={papers}
                onItemClick={(item) => setPaper(item.label)}
              />
              <CommandPalettePage
                value="language"
                title="Language"
                items={languages}
                onItemClick={(item) => setLanguage(item.label)}
              />
            </>
          }
        />
      </CommandPalette>
      <p className="text-muted-foreground text-sm">
        {paper} paper, in {language}
      </p>
    </div>
  );
}
