import { cn } from "cn";
import {
  buttonVariants,
  Container,
  formatDate,
  IconButton,
  MobileNav,
  MobileNavContent,
  MobileNavFooter,
  MobileNavLink,
  MobileNavList,
  MobileNavTrigger,
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  NavbarLink,
  type NavbarProps,
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  type PlainDate,
  textClasses,
} from "glowyx-ui";
import { SearchIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ArticleMiddle, ReadingLine, SectionsRow, TitlePiece } from "./site-header-publication-bar";
import {
  type HeaderEar,
  type HeaderLink,
  date as ourDate,
  ears as ourEars,
  labels as ourLabels,
  locale as ourLocale,
  motto as ourMotto,
  name as ourName,
  search as ourSearch,
  sections as ourSections,
  signIn as ourSignIn,
  subscribe as ourSubscribe,
} from "./site-header-publication-data";

export interface SiteHeaderPublicationProps extends Omit<NavbarProps, "children"> {
  /** The name of the paper, as large as the page allows. */
  name?: string;
  /** Your own lettering in place of it: an `svg` or an `img` that is as wide as its box. */
  lettering?: ReactNode;
  /** Where the name leads. */
  home?: string;
  /** On the first page the name is its `h1`. On all others the page has a title of its own. */
  isFront?: boolean;
  /** The slim bar from the start, with this article's title and a line that fills as one reads. */
  article?: { id: string; title: string } | null;
  /** The slim bar from the start on every other page that isn't the front: a subject, the archive. */
  slim?: boolean;
  motto?: ReactNode;
  /** The day of the paper, from the build or the server. */
  date?: PlainDate | null;
  /** What stands at both sides of the name. */
  ears?: readonly [HeaderEar, HeaderEar] | null;
  /** One line above everything while something is going on: "Harbour road closed until noon". */
  breaking?: { label: string; text: string; href: string } | null;
  sections?: readonly HeaderLink[];
  search?: HeaderLink | null;
  signIn?: HeaderLink | null;
  subscribe?: HeaderLink | null;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/**
 * How many times its own size the name is wide, worked out from its letters and a little on the safe side,
 * so that a server draws it at its last size. Nothing is measured in the browser.
 */
function widthOf(name: string): number {
  let width = 0;
  for (const letter of name) {
    if (/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(letter)) width += 1.05;
    else if (/[mwMW@]/.test(letter)) width += 0.94;
    else if (/[iljtfrI.,:'’!| ]/.test(letter)) width += 0.42;
    else width += /[^\P{L}\p{Ll}]/u.test(letter) ? 0.76 : 0.62;
  }
  return Math.max(2, Math.round(width * 100) / 100);
}

/**
 * What leaves a phone's bar first, so that the name of the paper is read in full, also in large type. The
 * widths are the bar's, and all that leaves is in the menu.
 */
const steps = [
  { from: 14, hide: "max-md:@max-[14rem]/bar:hidden" },
  { from: 17, hide: "max-md:@max-[17rem]/bar:hidden" },
  { from: 20, hide: "max-md:@max-[20rem]/bar:hidden" },
  { from: 24, hide: "max-md:@max-[24rem]/bar:hidden" },
  { from: 28, hide: "max-md:@max-[28rem]/bar:hidden" },
  { from: 34, hide: "max-md:@max-[34rem]/bar:hidden" },
  { from: 40, hide: "max-md:@max-[40rem]/bar:hidden" },
] as const;

/** The class for what needs this much room, in rem. */
const hideBelow = (room: number) => steps.find(({ from }) => from >= room)?.hide ?? "max-md:hidden";

const ring =
  "rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

/** The top of a magazine: its name in the largest type, then its sections, and a slim bar once that has gone. */
export function SiteHeaderPublication({
  name = ourName,
  lettering,
  home = "/",
  isFront = false,
  article = null,
  slim = false,
  motto = ourMotto,
  date = ourDate,
  ears = ourEars,
  breaking = null,
  sections = ourSections,
  search = ourSearch,
  signIn = ourSignIn,
  subscribe = ourSubscribe,
  locale = ourLocale,
  labels: ownLabels,
  path,
  className,
  ...props
}: SiteHeaderPublicationProps) {
  const labels = { ...ourLabels, ...ownLabels };

  const em = widthOf(name);
  // The name in the bar's size, the menu, the gaps and both edges. Search adds its button, and Subscribe a word.
  const searchFrom = hideBelow(em * 1.125 + 8.5);
  const subscribeFrom = hideBelow(em * 1.125 + 10.25 + widthOf(subscribe?.label ?? "") * 0.875);

  const searchLink = search && (
    <IconButton label={search.label} render={<a href={search.href} />}>
      <SearchIcon />
    </IconButton>
  );
  const searchInBar = searchLink && (
    <span className={cn("contents", searchFrom)}>{searchLink}</span>
  );
  /** Everything of the header on a phone. */
  const menu = (
    <MobileNav path={path}>
      <MobileNavTrigger label={labels.menu} hideFrom="md" className="-me-2.5" />
      <MobileNavContent title={name} closeLabel={labels.close}>
        <MobileNavList label={labels.sections}>
          {sections.map(({ label, href }) => (
            <MobileNavLink key={label} href={href}>
              {label}
            </MobileNavLink>
          ))}
          {search && (
            <MobileNavLink href={search.href} icon={<SearchIcon />}>
              {search.label}
            </MobileNavLink>
          )}
        </MobileNavList>
        {(signIn || subscribe) && (
          <MobileNavFooter>
            {signIn && (
              <a href={signIn.href} className={buttonVariants({ variant: "outline", size: "lg" })}>
                {signIn.label}
              </a>
            )}
            {subscribe && (
              <a href={subscribe.href} className={buttonVariants({ size: "lg" })}>
                {subscribe.label}
              </a>
            )}
          </MobileNavFooter>
        )}
      </MobileNavContent>
    </MobileNav>
  );
  const buttons = (
    <>
      {signIn && (
        <a
          href={signIn.href}
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "max-md:hidden")}
        >
          {signIn.label}
        </a>
      )}
      {subscribe && (
        <a href={subscribe.href} className={buttonVariants({ size: "sm" })}>
          {subscribe.label}
        </a>
      )}
    </>
  );

  const menuOfSections = (
    <NavbarContent showFrom="md">
      <NavigationMenu label={labels.bar} moreLabel={labels.more} path={path} variant="plain">
        <NavigationMenuList>
          {sections.map(({ label, href }) => (
            <NavigationMenuItem key={label}>
              <NavigationMenuLink href={href}>{label}</NavigationMenuLink>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
      </NavigationMenu>
    </NavbarContent>
  );
  const small = (
    <NavbarBrand href={home} homeLabel={labels.home}>
      <span
        style={{ "--em": em } as object}
        // Smaller where text is large and the window narrow, beside the menu.
        className="min-w-0 truncate text-[length:clamp(0.875rem,(100cqi-5rem)/var(--em),1.125rem)] leading-tight tracking-tight [font-family:var(--glowyx-font-heading,var(--font-heading,inherit))] [font-weight:var(--glowyx-heading-weight,700)]"
      >
        {name}
      </span>
    </NavbarBrand>
  );

  if (article || slim) {
    return (
      <Navbar variant="line" path={path} {...props} className={cn("@container/bar", className)}>
        {small}
        {article ? (
          <ArticleMiddle id={article.id} title={article.title}>
            {menuOfSections}
          </ArticleMiddle>
        ) : (
          menuOfSections
        )}
        <NavbarActions>
          {searchInBar}
          {(signIn || subscribe) && <span className="contents max-sm:hidden">{buttons}</span>}
          {menu}
        </NavbarActions>
        {article && <ReadingLine id={article.id} />}
      </Navbar>
    );
  }

  // Between two ears a long name would be as small as a headline.
  const isBetween = ears !== null && em < 9;
  const Name = isFront ? "h1" : "p";
  const day = date && formatDate(date, { locale, dateStyle: "full" });

  const ear = ({ title, text, href }: HeaderEar, isLast: boolean) => (
    <div
      className={cn(
        "min-w-0",
        isLast && "border-border border-s ps-4 sm:ps-6",
        isBetween && "@5xl/piece:row-start-1",
        isBetween && !isLast && "@5xl/piece:col-start-1",
        isBetween &&
          isLast &&
          "@5xl/piece:col-start-3 @5xl/piece:justify-self-end @5xl/piece:border-0 @5xl/piece:ps-0 @5xl/piece:text-end",
      )}
    >
      <a href={href} className={cn("group/ear block text-sm/5 max-sm:text-[0.8125rem]/4.5", ring)}>
        <span className="block font-semibold underline-offset-4 group-hover/ear:underline">
          {title}
        </span>{" "}
        <span className="block text-muted-foreground">{text}</span>
      </a>
    </div>
  );

  const piece = (
    <Container>
      <div className="@container/piece">
        <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
          {/* A phone has room for the day and not for its name. */}
          {day && date && (
            <time
              dateTime={date}
              className="text-muted-foreground text-sm tabular-nums"
              suppressHydrationWarning
            >
              {day}
            </time>
          )}
          <div className="ms-auto flex items-center gap-1.5 print:hidden">
            {searchLink && <span className="contents max-md:hidden">{searchLink}</span>}
            {buttons}
            {menu}
          </div>
        </div>
        <div
          className={cn(
            "grid grid-cols-1 items-center gap-x-8 gap-y-3 pt-1 pb-5",
            isBetween &&
              "@5xl/piece:grid-cols-[minmax(11rem,1fr)_auto_minmax(11rem,1fr)] @5xl/piece:pt-0 @5xl/piece:pb-7",
          )}
        >
          <div className={cn("min-w-0 text-center", isBetween && "@5xl/piece:col-start-2")}>
            <Name className="m-0">
              <a
                href={home}
                aria-current={isFront ? "page" : undefined}
                className={cn("relative inline-block max-w-full text-foreground", ring)}
              >
                {lettering ? (
                  <>
                    {lettering}
                    <span className="sr-only">{name}</span>
                  </>
                ) : (
                  <span
                    style={{ "--em": em } as object}
                    className={cn(
                      "block text-balance wrap-anywhere text-[length:clamp(1.75rem,100cqi/var(--em),8.5rem)] leading-[1.12] tracking-[-0.035em] [font-family:var(--glowyx-font-heading,var(--font-heading,inherit))] [font-weight:var(--glowyx-heading-weight,700)]",
                      isBetween &&
                        "@5xl/piece:text-[length:clamp(1.75rem,(100cqi-26rem)/var(--em),8.5rem)]",
                    )}
                  >
                    {name}
                  </span>
                )}
                <span className="sr-only">, {labels.home}</span>
              </a>
            </Name>
            {motto && (
              <p className={cn(textClasses({ size: "body-sm", tone: "muted" }), "mt-1.5")}>
                {motto}
              </p>
            )}
          </div>
          {ears && (
            // After the name in the page, and beside it on a wide one.
            <div
              className={cn(
                "grid grid-cols-2 gap-x-4 border-border border-t pt-3 sm:gap-x-6 print:hidden",
                isBetween && "@5xl/piece:contents",
              )}
            >
              {ear(ears[0], false)}
              {ear(ears[1], true)}
            </div>
          )}
        </div>
      </div>
    </Container>
  );

  return (
    <header
      {...props}
      className={cn("relative bg-background text-foreground wrap-break-word", className)}
    >
      {breaking && (
        <a
          href={breaking.href}
          className="block bg-primary text-primary-foreground text-sm focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:-outline-offset-4 focus-visible:outline-primary-foreground hover:underline"
        >
          <Container className="py-2.5">
            <strong className="font-semibold">{breaking.label}</strong> {breaking.text}
          </Container>
        </a>
      )}
      <TitlePiece
        path={path}
        piece={piece}
        sections={
          <Container className="print:hidden">
            <Navbar
              render={<div />}
              position="static"
              variant="line"
              path={path}
              width="full"
              className="z-auto border-t-2 border-t-foreground"
            >
              <SectionsRow label={labels.sections} path={path}>
                {sections.map(({ label, href }) => (
                  <NavbarLink key={label} href={href}>
                    {label}
                  </NavbarLink>
                ))}
              </SectionsRow>
            </Navbar>
          </Container>
        }
        bar={
          <>
            {small}
            {menuOfSections}
            <NavbarActions>
              {searchInBar}
              {subscribe && (
                <a
                  href={subscribe.href}
                  className={cn(buttonVariants({ size: "sm" }), subscribeFrom)}
                >
                  {subscribe.label}
                </a>
              )}
              {menu}
            </NavbarActions>
          </>
        }
      />
    </header>
  );
}
