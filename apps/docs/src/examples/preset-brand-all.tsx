import { Button, Link, Switch, ThemeScope, themeSettings } from "glowyx-ui";

export default function PresetBrandAll() {
  return (
    <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-3">
      {themeSettings.brand.map((brand) => (
        <ThemeScope
          key={brand}
          brand={brand}
          className="flex flex-col items-start gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground"
        >
          <div className="flex w-full items-center justify-between gap-2">
            <p className="font-medium">{brand}</p>
            <Switch defaultChecked aria-label={`News in ${brand}`} />
          </div>
          <Button size="sm">Subscribe</Button>
          <p className="text-sm">
            <Link href={`#${brand}`}>What we send</Link>
          </p>
        </ThemeScope>
      ))}
    </div>
  );
}
