import {
  Button,
  buttonVariants,
  DirectionProvider,
  MobileNav,
  MobileNavContent,
  type MobileNavContentProps,
  MobileNavFooter,
  MobileNavGroup,
  MobileNavLink,
  MobileNavList,
  type MobileNavProps,
  MobileNavTrigger,
} from "glowyx-ui";
import type { ReactNode } from "react";

const many = Array.from({ length: 12 }, (_, at) => at);

const Site = ({
  from,
  action = <Button size="lg">Book a journey through the north</Button>,
  ...props
}: MobileNavProps & Pick<MobileNavContentProps, "from"> & { action?: ReactNode }) => (
  <main>
    <header
      style={{ position: "sticky", top: 0, height: 56, display: "flex", background: "Canvas" }}
    >
      <MobileNav {...props}>
        <MobileNavTrigger hideFrom="md" />
        <MobileNavContent from={from}>
          <MobileNavList>
            <MobileNavGroup label="Shop" href="/shop">
              <MobileNavGroup label="Lamps">
                <MobileNavLink href="/shop/lamps/table">Table lamps</MobileNavLink>
                <MobileNavLink href="/shop/lamps/floor">Floor lamps</MobileNavLink>
              </MobileNavGroup>
            </MobileNavGroup>
            <MobileNavLink href="#prices">Prices</MobileNavLink>
            {many.map((at) => (
              <MobileNavLink key={at} href={`/${at}`}>{`Page ${at}`}</MobileNavLink>
            ))}
          </MobileNavList>
          <MobileNavFooter>{action}</MobileNavFooter>
        </MobileNavContent>
      </MobileNav>
    </header>
    <div style={{ height: 2000 }}>Start</div>
    <h2 id="prices" style={{ scrollMarginTop: 56 }}>
      Prices
    </h2>
    <button type="button">After</button>
    <div style={{ height: 2000 }} />
  </main>
);

export const Side = () => <Site />;
export const Linked = () => (
  <Site
    action={
      <a href="/book" className={buttonVariants({ size: "lg" })}>
        Book a journey through the north
      </a>
    }
  />
);
export const Full = () => <Site from="full" />;
export const Top = () => <Site from="top" />;
export const Drill = () => <Site levels="drill" />;
export const TopDrill = () => <Site from="top" levels="drill" />;
export const Current = () => <Site path="/shop/lamps/table" />;
export const CurrentDrill = () => <Site levels="drill" path="/shop/lamps/table" />;
export const Back = () => <Site backCloses />;
export const RightToLeft = () => (
  <DirectionProvider direction="rtl">
    <Site />
  </DirectionProvider>
);
