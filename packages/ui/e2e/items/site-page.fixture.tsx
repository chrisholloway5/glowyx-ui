// Whole pages, as the templates put them together. site-page.spec.ts uses each like a person.
import {
  Button,
  Input,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  useEdgeInset,
} from "glowyx-ui";
import { type CSSProperties, type ReactNode, useState } from "react";
import {
  Hero,
  HeroActions,
  HeroCopy,
  HeroEyebrow,
  HeroText,
  HeroTitle,
} from "../../src/components/ui/hero-parts.js";
import { SitePage, SitePageMain, type SitePageProps } from "../../src/components/ui/site-page.js";
import { definePageLook } from "../../src/lib/page-look.js";

const paper = definePageLook({
  name: "paper",
  light: {
    background: "oklch(0.975 0.012 85)",
    foreground: "oklch(0.24 0.03 50)",
    card: "oklch(0.99 0.006 85)",
    "card-foreground": "oklch(0.24 0.03 50)",
    popover: "oklch(0.99 0.006 85)",
    "popover-foreground": "oklch(0.24 0.03 50)",
    primary: "oklch(0.46 0.13 35)",
    "primary-foreground": "oklch(0.98 0.01 85)",
    muted: "oklch(0.94 0.016 85)",
    "muted-foreground": "oklch(0.45 0.03 55)",
    border: "oklch(0.87 0.02 80)",
    ring: "oklch(0.52 0.14 35)",
  },
  dark: {
    background: "oklch(0.18 0.015 50)",
    foreground: "oklch(0.95 0.015 85)",
    card: "oklch(0.22 0.018 50)",
    "card-foreground": "oklch(0.95 0.015 85)",
    popover: "oklch(0.24 0.018 50)",
    "popover-foreground": "oklch(0.95 0.015 85)",
    primary: "oklch(0.78 0.11 50)",
    "primary-foreground": "oklch(0.2 0.03 50)",
    muted: "oklch(0.3 0.018 50)",
    "muted-foreground": "oklch(0.78 0.02 80)",
    border: "oklch(0.36 0.02 50)",
    ring: "oklch(0.78 0.11 50)",
  },
  radius: "0.25rem",
  displayFont: '"Iowan Old Style", Georgia, serif',
});

const harbour = definePageLook({
  name: "harbour",
  light: { primary: "oklch(0.45 0.09 200)", ring: "oklch(0.5 0.1 200)" },
  dark: { primary: "oklch(0.8 0.1 195)", ring: "oklch(0.8 0.1 195)" },
  textFont: "Verdana, sans-serif",
});

export const looks = [paper, harbour];

const row = "flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2";

// What the spec measures stands in style: styles.css has classes for the library's own elements only.
const atTop: CSSProperties = {
  position: "sticky",
  top: 0,
  zIndex: 40,
  minHeight: "3.5rem",
  boxSizing: "border-box",
  background: "var(--background)",
};
const atFoot: CSSProperties = {
  position: "fixed",
  insetInline: 0,
  bottom: 0,
  zIndex: 40,
  height: "4rem",
  boxSizing: "border-box",
  background: "var(--card)",
};
const far: CSSProperties = { marginBottom: 900 };

function Header({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return (
    <header style={atTop} className={`border-border border-b ${row} ${className}`}>
      <strong className="me-auto">Brindlemoor Books</strong>
      <a href="#prices">Prices</a>
      {children}
    </header>
  );
}

function Opening() {
  return (
    <Hero aria-label="Welcome">
      <HeroCopy>
        <HeroEyebrow>Bookbinding since spring</HeroEyebrow>
        <HeroTitle>Old books, ready for another hundred years</HeroTitle>
        <HeroText>
          Bring us a loose spine or a torn page, and take home a book you can read.
        </HeroText>
        <HeroActions>
          <Button>Book a visit</Button>
        </HeroActions>
      </HeroCopy>
    </Hero>
  );
}

function Whole(props: SitePageProps) {
  return (
    <SitePage look={paper} headerHeight="3.5rem" barHeight="4rem" {...props}>
      <Header>
        <Popover>
          <PopoverTrigger render={<Button size="sm" variant="outline" />}>Hours</PopoverTrigger>
          <PopoverContent>
            <PopoverTitle>Open from Tuesday to Saturday</PopoverTitle>
          </PopoverContent>
        </Popover>
      </Header>
      <SitePageMain>
        <Opening />
        <section className="dark bg-background p-8 text-foreground" data-testid="inverse">
          <h2>By lamplight</h2>
          <p style={far}>We work late on Thursdays.</p>
        </section>
        <section id="prices" className="px-4 py-8">
          <h2 className="font-semibold text-2xl">Prices</h2>
          <p style={far}>A new spine costs 40 euros.</p>
        </section>
      </SitePageMain>
      <footer style={{ paddingBlock: "2rem" }} className="border-border border-t px-4">
        <label>
          Your email <Input type="email" />
        </label>
      </footer>
      <div data-testid="bar" style={atFoot} className={row}>
        <Button size="sm">Book a visit</Button>
      </div>
    </SitePage>
  );
}

/** A page that somebody leaves for one without a look. */
export function InTheWindow() {
  const [here, setHere] = useState(true);
  return (
    <>
      {here && <Whole />}
      <button
        type="button"
        style={{ position: "fixed", insetInlineEnd: 8, top: "50%", zIndex: 50 }}
        onClick={() => setHere(!here)}
      >
        {here ? "Leave" : "Come back"}
      </button>
    </>
  );
}

function Measured() {
  const bar = useEdgeInset("top");
  return (
    <div ref={bar} style={{ ...atTop, height: "5rem" }}>
      <a href="#prices">Prices</a>
    </div>
  );
}

/** Its bar says by itself how high it is. */
export function MeasuredHeader() {
  return (
    <SitePage>
      <Measured />
      <SitePageMain>
        <h1 style={far}>Repairs</h1>
        <h2 id="prices" style={far}>
          Prices
        </h2>
      </SitePageMain>
    </SitePage>
  );
}

/** Two looks side by side, each in its frame. */
export function SideBySide() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {looks.map((look) => (
        <SitePage
          key={look.name}
          look={look}
          scope="element"
          headerHeight="3.5rem"
          skipLinks={[]}
          className="rounded-lg border border-border"
          data-testid={look.name}
        >
          <Header className="rounded-t-lg" />
          <SitePageMain render={<div />} id={`${look.name}-main`}>
            <Opening />
          </SitePageMain>
          <footer className="border-border border-t p-4 text-muted-foreground text-sm">
            Open from Tuesday to Saturday
          </footer>
        </SitePage>
      ))}
    </div>
  );
}
