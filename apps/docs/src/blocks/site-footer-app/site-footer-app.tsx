import { cn } from "cn";
import { SiteFooter, SiteFooterLink, type SiteFooterProps } from "glowyx-ui";
import {
  type FooterLink,
  labels as ourLabels,
  links as ourLinks,
  region as ourRegion,
  statusHref as ourStatusHref,
  version as ourVersion,
} from "./site-footer-app-data";
import {
  AboutVersion,
  type ServiceCheck,
  type ServiceState,
  ServiceStatus,
  type ThemeChoice,
  ThemeChoices,
} from "./site-footer-app-parts";

export interface SiteFooterAppProps extends Omit<SiteFooterProps, "children"> {
  /** Your page with the state of the service. `null` leaves the state out. */
  statusHref?: string | null;
  /** What your server knew as it sent the page. */
  state?: ServiceState | undefined;
  /** Asks how the service is, once the row is seen and then every `checkEvery` seconds. */
  onCheck?: ServiceCheck | undefined;
  /** Default `300`, five minutes. A hidden tab doesn't ask. */
  checkEvery?: number;
  version?: string;
  region?: string;
  links?: readonly FooterLink[];
  /** What was chosen, such as `mode` of `useTheme`. `null` leaves the switch out. */
  theme?: ThemeChoice | null | undefined;
  onThemeChange?: ((theme: ThemeChoice) => void) | undefined;
  labels?: Partial<typeof ourLabels>;
}

/** Two things that stand at both ends of a row on a phone, and side by side where there is room. */
const group =
  "flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 @[40rem]/foot:justify-start @[40rem]/foot:gap-x-6";

/** The last row of an app: how the service is, what is running, help, and light or dark. */
export function SiteFooterApp({
  statusHref = ourStatusHref,
  state,
  onCheck,
  checkEvery = 300,
  version = ourVersion,
  region = ourRegion,
  links = ourLinks,
  theme,
  onThemeChange,
  labels: ownLabels,
  className,
  ...props
}: SiteFooterAppProps) {
  const labels = { ...ourLabels, ...ownLabels };
  return (
    <SiteFooter
      variant="line"
      width="full"
      {...props}
      className={cn(
        "pt-2! pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] text-xs/4 [container:foot/inline-size]",
        className,
      )}
    >
      {/* One order for the eye, the Tab key and a screen reader: two rows on a phone, else one. */}
      <div className="flex min-h-8 flex-col gap-x-6 gap-y-2 @[40rem]/foot:flex-row @[40rem]/foot:items-center @[40rem]/foot:justify-between">
        {(statusHref !== null || version || region) && (
          <div className={group}>
            {statusHref !== null && (
              <ServiceStatus
                href={statusHref}
                state={state}
                onCheck={onCheck}
                checkEvery={checkEvery}
                labels={labels}
              />
            )}
            {(version || region) && (
              <AboutVersion version={version} region={region} labels={labels} />
            )}
          </div>
        )}
        {(links.length > 0 || theme !== null) && (
          <div className={cn(group, "@[40rem]/foot:ms-auto")}>
            {links.length > 0 && (
              <nav
                aria-label={labels.links}
                className="min-w-0 flex-[1_1_8rem] @[40rem]/foot:flex-initial"
              >
                <ul className="m-0 flex list-none flex-wrap gap-x-4 p-0">
                  {links.map(({ label, href }) => (
                    <li key={label} className="min-w-0">
                      <SiteFooterLink href={href} className="pointer-coarse:py-3.5">
                        {label}
                      </SiteFooterLink>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            {theme !== null && (
              <ThemeChoices value={theme} onValueChange={onThemeChange} labels={labels} />
            )}
          </div>
        )}
      </div>
    </SiteFooter>
  );
}
