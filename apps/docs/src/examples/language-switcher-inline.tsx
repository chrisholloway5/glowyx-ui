import { LanguageSwitcher } from "glowyx-ui";

const languages = [
  { code: "en", href: "/en/tickets/" },
  { code: "cy", href: "/cy/tickets/" },
];

export default function LanguageSwitcherInline() {
  return (
    <footer className="flex w-full max-w-lg flex-wrap items-center justify-between gap-x-6 gap-y-2 border-border border-t pt-3 text-muted-foreground text-sm">
      <p>Open from Tuesday to Sunday</p>
      <LanguageSwitcher variant="inline" languages={languages} value="en" />
    </footer>
  );
}
