/**
 * Every part that takes an address, given one that runs a script. React 19 makes such an address
 * harmless by itself, and React 18 lets it through: CI runs these tests on both.
 */
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import {
  type ComponentPropsWithoutRef,
  createElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { describe, expect, it, vi } from "vitest";
import { AuthIdentity, AuthSwitch } from "../src/components/ui/auth-parts.js";
import { AuthProviders } from "../src/components/ui/auth-providers.js";
import * as Ui from "../src/index.js";

const script = "javascript:alert(1)";
const icon = <svg aria-hidden="true" />;
const name = "Harbour";

/** Stands for the link of a router, which fails without an address. */
const RouterLink = ({ to, ...props }: { to: string } & ComponentPropsWithoutRef<"a">) =>
  createElement("a", { "data-router": "", ...props, href: to.toString() });

/** Another router's link: its place is an object. */
const PlaceLink = ({ to }: { to: { pathname: string } }) => <a href={to.pathname}>{name}</a>;

const plainLink = createElement("a", { href: script });

interface Given {
  href?: string;
  render?: ReactElement;
}
const ways: Record<string, Given> = {
  "its own address": { href: script },
  "its own address, with a line break and spaces": { href: ` \n java\nscript:alert(1)` },
  "its own address, beside a router's link": { href: script, render: <RouterLink to="/notes" /> },
  "the address of a plain link in render": { render: plainLink },
  "the address of a router's link in render": { render: <RouterLink to={script} /> },
};

const inList = (children: ReactNode) => <ul>{children}</ul>;

/** With an address of their own and with a link in `render`. */
const parts: Record<string, (link: Given) => ReactElement> = {
  Link: (link) => <Ui.Link {...link}>{name}</Ui.Link>,
  LinkOverlay: (link) => (
    <Ui.LinkArea>
      <Ui.LinkOverlay {...link}>{name}</Ui.LinkOverlay>
    </Ui.LinkArea>
  ),
  AppStoreButton: (link) => <Ui.AppStoreButton title={name} {...link} />,
  BarList: (link) => <Ui.BarList label="Pages" data={[{ name, value: 3, ...link }]} />,
  BottomNavItem: (link) => (
    <Ui.BottomNav>
      <Ui.BottomNavItem label={name} icon={icon} {...link} />
    </Ui.BottomNav>
  ),
  BreadcrumbsLink: (link) => <Ui.BreadcrumbsLink {...link}>{name}</Ui.BreadcrumbsLink>,
  ConversationListItem: (link) => (
    <Ui.ConversationList label="Chats">
      <Ui.ConversationListItem value="a" title={name} {...link} />
    </Ui.ConversationList>
  ),
  DockItem: (link) => (
    <Ui.Dock label="Tools">
      <Ui.DockItem label={name} {...link}>
        {icon}
      </Ui.DockItem>
    </Ui.Dock>
  ),
  ItemTitle: (link) => (
    <Ui.ItemList>
      <Ui.Item {...link}>
        <Ui.ItemTitle>{name}</Ui.ItemTitle>
      </Ui.Item>
    </Ui.ItemList>
  ),
  MobileNavLink: (link) => (
    <Ui.MobileNav defaultOpen>
      <Ui.MobileNavContent from="top">
        <Ui.MobileNavList>
          <Ui.MobileNavLink {...link}>{name}</Ui.MobileNavLink>
        </Ui.MobileNavList>
      </Ui.MobileNavContent>
    </Ui.MobileNav>
  ),
  NavLevelsLink: (link) => (
    <Ui.NavLevels label="Pages">
      <Ui.NavLevelsPanel>
        <Ui.NavLevelsLink {...link}>{name}</Ui.NavLevelsLink>
      </Ui.NavLevelsPanel>
    </Ui.NavLevels>
  ),
  NavListLink: (link) => (
    <Ui.NavList label="Pages">
      <Ui.NavListItem>
        <Ui.NavListLink {...link}>{name}</Ui.NavListLink>
      </Ui.NavListItem>
    </Ui.NavList>
  ),
  NavRailItem: (link) => (
    <Ui.SidebarProvider>
      <Ui.NavRail>
        <Ui.NavRailContent>
          <Ui.NavRailItem label={name} icon={icon} {...link} />
        </Ui.NavRailContent>
      </Ui.NavRail>
    </Ui.SidebarProvider>
  ),
  NavbarBrand: (link) => (
    <Ui.Navbar>
      <Ui.NavbarBrand {...link}>{name}</Ui.NavbarBrand>
    </Ui.Navbar>
  ),
  NavbarLink: (link) => (
    <Ui.Navbar>
      <Ui.NavbarContent>
        <Ui.NavbarLink {...link}>{name}</Ui.NavbarLink>
      </Ui.NavbarContent>
    </Ui.Navbar>
  ),
  MegaMenuLink: (link) => (
    <Ui.NavigationMenu label="Pages" defaultValue="a">
      <Ui.NavigationMenuList>
        <Ui.NavigationMenuItem value="a">
          <Ui.NavigationMenuTrigger>Open</Ui.NavigationMenuTrigger>
          <Ui.NavigationMenuContent>
            <Ui.MegaMenuPanel>
              <Ui.MegaMenuColumn title="Column">
                <Ui.MegaMenuLink title={name} {...link} />
              </Ui.MegaMenuColumn>
            </Ui.MegaMenuPanel>
          </Ui.NavigationMenuContent>
        </Ui.NavigationMenuItem>
      </Ui.NavigationMenuList>
    </Ui.NavigationMenu>
  ),
  MenuLinkItem: (link) => (
    <Ui.Menu defaultOpen>
      <Ui.MenuTrigger>Open</Ui.MenuTrigger>
      <Ui.MenuContent>
        <Ui.MenuLinkItem {...link}>{name}</Ui.MenuLinkItem>
      </Ui.MenuContent>
    </Ui.Menu>
  ),
  NavigationMenuLink: (link) => (
    <Ui.NavigationMenu label="Pages">
      <Ui.NavigationMenuList>
        <Ui.NavigationMenuItem>
          <Ui.NavigationMenuLink {...link}>{name}</Ui.NavigationMenuLink>
        </Ui.NavigationMenuItem>
      </Ui.NavigationMenuList>
    </Ui.NavigationMenu>
  ),
  NavigationMenuPanelLink: (link) => (
    <Ui.NavigationMenu label="Pages" defaultValue="a">
      <Ui.NavigationMenuList>
        <Ui.NavigationMenuItem value="a">
          <Ui.NavigationMenuTrigger>Open</Ui.NavigationMenuTrigger>
          <Ui.NavigationMenuContent>
            <Ui.NavigationMenuPanelLink title={name} {...link} />
          </Ui.NavigationMenuContent>
        </Ui.NavigationMenuItem>
      </Ui.NavigationMenuList>
    </Ui.NavigationMenu>
  ),
  "OrderCardActions, in the row": (link) => (
    <Ui.OrderCard number={7} status={{ label: "Sent" }}>
      <Ui.OrderCardActions actions={[{ label: name, ...link }]} />
    </Ui.OrderCard>
  ),
  PageHeaderAction: (link) => (
    <Ui.PageHeader>
      <Ui.PageHeaderActions>
        <Ui.PageHeaderAction {...link}>{name}</Ui.PageHeaderAction>
      </Ui.PageHeaderActions>
    </Ui.PageHeader>
  ),
  PaginationLink: (link) => <Ui.PaginationLink {...link}>{name}</Ui.PaginationLink>,
  PaginationNext: (link) => <Ui.PaginationNext label={name} {...link} />,
  PreviewCardTrigger: (link) => (
    <Ui.PreviewCard>
      <Ui.PreviewCardTrigger {...link}>{name}</Ui.PreviewCardTrigger>
    </Ui.PreviewCard>
  ),
  PreviousLink: (link) => (
    <Ui.PreviousNext>
      <Ui.PreviousLink title={name} {...(link as { href: string })} />
    </Ui.PreviousNext>
  ),
  ProductCardTitle: (link) => (
    <Ui.ProductCard>
      <Ui.ProductCardBody>
        <Ui.ProductCardTitle {...link}>{name}</Ui.ProductCardTitle>
      </Ui.ProductCardBody>
    </Ui.ProductCard>
  ),
  SetupChecklistAction: (link) => (
    <Ui.SetupChecklist>
      <Ui.SetupChecklistItem id="a" title="First">
        <Ui.SetupChecklistContent>
          <Ui.SetupChecklistAction {...link}>{name}</Ui.SetupChecklistAction>
        </Ui.SetupChecklistContent>
      </Ui.SetupChecklistItem>
    </Ui.SetupChecklist>
  ),
  SiteFooterLink: (link) => inList(<Ui.SiteFooterLink {...link}>{name}</Ui.SiteFooterLink>),
  SiteFooterSocial: (link) => (
    <Ui.SiteFooterSocial label={name} {...(link as { href: string })}>
      {icon}
    </Ui.SiteFooterSocial>
  ),
  SpeedDialLinkItem: (link) => (
    <Ui.SpeedDial defaultOpen>
      <Ui.SpeedDialTrigger aria-label="Create" />
      <Ui.SpeedDialContent>
        <Ui.SpeedDialLinkItem icon={icon} {...link}>
          {name}
        </Ui.SpeedDialLinkItem>
      </Ui.SpeedDialContent>
    </Ui.SpeedDial>
  ),
  TabNavLink: (link) => (
    <Ui.TabNav label="Pages">
      <Ui.TabNavLink {...link}>{name}</Ui.TabNavLink>
    </Ui.TabNav>
  ),
  Tag: (link) => <Ui.Tag {...link}>{name}</Ui.Tag>,
  ToolbarLink: (link) => (
    <Ui.Toolbar label="Tools">
      <Ui.ToolbarLink {...link}>{name}</Ui.ToolbarLink>
    </Ui.Toolbar>
  ),
  VideoThumbnail: (link) => <Ui.VideoThumbnail src="/a.png" title={name} {...link} />,
};

/** One row, whose link is drawn by a router of the app's own. */
function RowOf({ link }: { link: ReactElement }) {
  const table = Ui.useDataTable({
    rows: [{ id: "a", name }],
    columns: [{ id: "name", header: "Name" }],
    getRowId: ({ id }) => id,
  });
  return <Ui.DataTable table={table} label="Rows" rowHref={() => "/a"} renderLink={() => link} />;
}

/** Those that only take a link in `render`, or in a part that is named otherwise. */
const drawn: Record<string, (link: ReactElement) => ReactElement> = {
  DataTable: (link) => <RowOf link={link} />,
  OrgChartNode: (link) => <Ui.OrgChartNode name={name} href="/a" linkRender={link} />,
  Button: (link) => (
    <Ui.Button nativeButton={false} render={link}>
      {name}
    </Ui.Button>
  ),
  IconButton: (link) => (
    <Ui.IconButton label={name} render={link}>
      {icon}
    </Ui.IconButton>
  ),
  Badge: (link) => <Ui.Badge render={link}>{name}</Ui.Badge>,
  Card: (link) => <Ui.Card render={link}>{name}</Ui.Card>,
  GradientText: (link) => <Ui.GradientText render={link}>{name}</Ui.GradientText>,
  HoverHighlightItem: (link) => (
    <Ui.HoverHighlight>
      <Ui.HoverHighlightItem value="a" render={link}>
        {name}
      </Ui.HoverHighlightItem>
    </Ui.HoverHighlight>
  ),
  HoverReveal: (link) => <Ui.HoverReveal render={link}>{name}</Ui.HoverReveal>,
  OrbitItem: (link) => (
    <Ui.Orbit>
      <Ui.OrbitRing>
        <Ui.OrbitItem render={link}>{name}</Ui.OrbitItem>
      </Ui.OrbitRing>
    </Ui.Orbit>
  ),
  SpotlightCard: (link) => <Ui.SpotlightCard render={link}>{name}</Ui.SpotlightCard>,
  TiltCard: (link) => <Ui.TiltCard render={link}>{name}</Ui.TiltCard>,
  CartButton: (link) => <Ui.CartButton shape="label" labels={{ cart: name }} render={link} />,
};

/** Those that take an address and draw the link themselves. */
const own: Record<string, ReactElement> = {
  AddToCalendar: (
    <Ui.AddToCalendar
      event={{ id: "a", title: name, start: "2027-03-01T10:00:00Z", end: "2027-03-01T11:00:00Z" }}
      href={script}
      links={[]}
      allowPast
      labels={{ add: name }}
    />
  ),
  AuthIdentity: <AuthIdentity value="ines@example.com" changeHref={script} changeLabel={name} />,
  AuthProviders: <AuthProviders providers={[{ id: "a", name, href: script }]} />,
  AuthSwitch: <AuthSwitch question="New here?" action={name} href={script} />,
  AvatarGroup: <Ui.AvatarGroup label="Team" people={[{ name, href: script }]} />,
  BundlePickerItem: (
    <Ui.BundlePicker currency="EUR" locale="en-IE">
      <Ui.BundlePickerItem value="a" name={name} price="24.00" href={script} />
    </Ui.BundlePicker>
  ),
  "Cart, its lines": (
    <Ui.Cart
      currency="EUR"
      locale="en-IE"
      items={[{ id: "a", name, price: "24.00", quantity: 1, href: script }]}
    />
  ),
  BrowserFrame: (
    <Ui.BrowserFrame label={name}>
      <Ui.BrowserFrameScreen pageSrc={script} />
    </Ui.BrowserFrame>
  ),
  "Comment, its author": (
    <Ui.Comment author={{ name, href: script }}>
      <Ui.CommentHeader />
    </Ui.Comment>
  ),
  "CommentThread, its authors": (
    <Ui.CommentThread
      label="Comments"
      comments={[{ id: "a", author: { name, href: script }, body: "Hello" }]}
    />
  ),
  CommitGraph: (
    <Ui.CommitGraph
      label="History"
      commits={[{ id: "a", message: name, parents: [], href: script }]}
    />
  ),
  DeliveryTrackerHeader: (
    <Ui.DeliveryTracker steps={[]}>
      <Ui.DeliveryTrackerHeader carrier="Post" trackingNumber={name} href={script} />
    </Ui.DeliveryTracker>
  ),
  ErrorFallback: <Ui.ErrorFallback title={name} homeHref={script} />,
  ErrorSummary: <Ui.ErrorSummary errors={[{ message: name, href: script }]} />,
  FigureCredit: <Ui.FigureCredit href={script}>{name}</Ui.FigureCredit>,
  FileItem: <Ui.FileItem name={name} href={script} />,
  FilePreview: <Ui.FilePreview file={{ url: script, name: `${name}.zip` }} />,
  "FilePreview, of a picture": <Ui.FilePreview file={{ url: script, name: `${name}.png` }} />,
  FileUpload: <Ui.FileUpload defaultValue={[{ id: "a", name, size: 3, url: script }]} />,
  GeneratedImage: <Ui.GeneratedImage src="/a.png" alt={name} href={script} />,
  LanguageSwitcher: (
    <Ui.LanguageSwitcher
      variant="inline"
      languages={[
        { code: "en", name: "English", href: "/en" },
        { code: "de", name, href: script },
      ]}
      defaultValue="en"
    />
  ),
  "LanguageSwitcher, by its hrefFor": (
    <Ui.LanguageSwitcher
      variant="inline"
      languages={["en", { code: "de", name }]}
      hrefFor={() => script}
      defaultValue="en"
    />
  ),
  LightboxTrigger: (
    <Ui.Lightbox items={[{ src: script, alt: name }]}>
      <Ui.LightboxTrigger index={0}>{name}</Ui.LightboxTrigger>
    </Ui.Lightbox>
  ),
  LoadMore: (
    <Ui.LoadMore onLoadMore={async () => {}} hasMore href={script} labels={{ load: name }} />
  ),
  MobileNavGroup: (
    <Ui.MobileNav defaultOpen>
      <Ui.MobileNavContent from="top">
        <Ui.MobileNavList>
          <Ui.MobileNavGroup label={name} href={script}>
            <Ui.MobileNavLink href="/a">A</Ui.MobileNavLink>
          </Ui.MobileNavGroup>
        </Ui.MobileNavList>
      </Ui.MobileNavContent>
    </Ui.MobileNav>
  ),
  NavLevelsTitle: (
    <Ui.NavLevels label="Pages">
      <Ui.NavLevelsPanel>
        <Ui.NavLevelsTitle href={script}>{name}</Ui.NavLevelsTitle>
      </Ui.NavLevelsPanel>
    </Ui.NavLevels>
  ),
  OrderCard: <Ui.OrderCard number={7} status={{ label: name }} href={script} />,
  Pager: <Ui.Pager total={50} hrefFor={() => script} labels={{ next: name }} />,
  QuickExit: <Ui.QuickExit href={script} label={name} />,
  RatingSummaryCount: <Ui.RatingSummary average={4} count={12} countHref={script} />,
  SettingsRow: (
    <Ui.SettingsList>
      <Ui.SettingsRow href={script}>
        <Ui.SettingsRowLabel>{name}</Ui.SettingsRowLabel>
      </Ui.SettingsRow>
    </Ui.SettingsList>
  ),
  ShareAction: (
    <Ui.ShareActions url="https://a.example/">
      <Ui.ShareAction action={{ id: "a", label: name, icon, href: () => script }} />
    </Ui.ShareActions>
  ),
  SignupFormNote: (
    <Ui.SignupForm>
      <Ui.SignupFormNote privacyHref={script} privacyLabel={name} />
    </Ui.SignupForm>
  ),
  SkipLink: <Ui.SkipLink href={script}>{name}</Ui.SkipLink>,
  TagGroup: <Ui.TagGroup label="Tags" items={[{ value: "a", label: name, href: script }]} />,
  VoucherAction: (
    <Ui.Voucher>
      <Ui.VoucherTitle>Spring coats</Ui.VoucherTitle>
      <Ui.VoucherAction href={script}>{name}</Ui.VoucherAction>
    </Ui.Voucher>
  ),
  WorkspaceSwitcherItem: (
    <Ui.WorkspaceSwitcher items={[{ id: "a", name, href: script }]} defaultOpen>
      <Ui.WorkspaceSwitcherTrigger />
      <Ui.WorkspaceSwitcherContent />
    </Ui.WorkspaceSwitcher>
  ),
};

const runs = (address: string) => /^javascript:/i.test(address.replace(/[\t\n\r]/g, "").trim());
const scripts = () =>
  [...document.querySelectorAll("*")].flatMap((element) =>
    ["href", "xlink:href", "src", "action", "formaction"]
      .map((attribute) => element.getAttribute(attribute) ?? "")
      .filter(runs),
  );

function check(element: ReactElement, words = name) {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  render(element);
  expect(scripts()).toEqual([]);
  expect(document.body.textContent + document.body.innerHTML).toContain(words);
}

describe("an address that runs a script", () => {
  it("is known by this test, or it would find nothing", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<RouterLink to={script}>{name}</RouterLink>);
    expect(scripts()).toHaveLength(1);
    expect(screen.getByText(name)).toHaveAttribute("href");
  });

  describe.each(Object.keys(parts))("%s", (part) => {
    it.each(Object.keys(ways))("leaves out %s", (way) => {
      check((parts[part] as (link: Given) => ReactElement)(ways[way] as Given));
    });
  });

  describe.each(Object.keys(drawn))("%s", (part) => {
    it.each([
      ["a plain link", plainLink],
      ["a router's link", <RouterLink key="router" to={script} />],
    ])("leaves out the address of %s in render", (_, link) => {
      check((drawn[part] as (link: ReactElement) => ReactElement)(link));
    });
  });

  // React writes them out as their text, and JSON from a stranger may hold a list where a text should be.
  describe.each([
    ["a list", [script]],
    ["a list in a list", [[script]]],
    ["a URL", new URL(script)],
    ["an object with a text of its own", { toString: (): string => script }],
  ])("in %s", (_, address) => {
    const href = address as unknown as string;
    it.each(["Link", "BreadcrumbsLink", "Tag", "PageHeaderAction", "SiteFooterSocial"])(
      "is left out by %s",
      (part) => {
        const draw = parts[part] as (link: Given) => ReactElement;
        check(draw({ href }));
        check(draw({ render: createElement("a", { href }) }));
      },
    );

    it("is left out by Button and FigureCredit", () => {
      check((drawn.Button as (link: ReactElement) => ReactElement)(createElement("a", { href })));
      check(<Ui.FigureCredit href={href}>{name}</Ui.FigureCredit>);
    });
  });

  it("is left out of a link inside a drawing, where it may have its older name", () => {
    const link = createElement("a", { xlinkHref: script }, <text>{name}</text>);
    check(
      <svg aria-label="Map" role="img">
        <Ui.Badge render={link} />
        <Ui.HoverReveal render={link} />
      </svg>,
    );
  });

  // SECURITY.md tells people to put it there, as such a part leaves a link of the app's own as it is.
  it("is left out by Link in the place of a tab, of a popup's button and in a function in render", () => {
    const link = <Ui.Link href={script}>{name}</Ui.Link>;
    check(
      <>
        <Ui.Tooltip>
          <Ui.TooltipTrigger render={link} />
        </Ui.Tooltip>
        <Ui.Dialog>
          <Ui.DialogTrigger nativeButton={false} render={link} />
        </Ui.Dialog>
        <Ui.Tabs defaultValue="a">
          <Ui.TabsList>
            <Ui.TabsTrigger value="a" nativeButton={false} render={link} />
          </Ui.TabsList>
        </Ui.Tabs>
        <Ui.Badge render={() => link} />
      </>,
    );
    expect(screen.getAllByText(name)).toHaveLength(4);
  });

  it("is no reason to fail for a router's place that has no text", () => {
    const to = Object.assign(Object.create(null), { pathname: "/notes" });
    render(<Ui.Badge render={<PlaceLink to={to} />} />);
    expect(screen.getByText(name)).toHaveAttribute("href", "/notes");
  });

  it.each(["NavListLink", "MenuLinkItem", "Link"])(
    "takes the press away from %s too",
    async (part) => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      vi.spyOn(console, "warn").mockImplementation(() => {});
      const onClick = vi.fn();
      const draw = parts[part] as (link: Given & { onClick: () => void }) => ReactElement;
      render(draw({ href: script, onClick }));
      await userEvent.click(screen.getByText(name));
      expect(onClick).not.toHaveBeenCalled();
    },
  );

  it("is left out by the menu of actions that have no room", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <Ui.DataTableActions max={0}>
        <Ui.Button nativeButton={false} render={plainLink}>
          {name}
        </Ui.Button>
      </Ui.DataTableActions>,
    );
    await userEvent.click(screen.getByRole("button", { name: "More actions" }));
    expect(await screen.findByRole("menuitem", { name })).toHaveAttribute("aria-disabled", "true");
    expect(scripts()).toEqual([]);
  });

  it.each(Object.keys(own))("is left out by %s", (part) => {
    check(own[part] as ReactElement, part === "RatingSummaryCount" ? "12" : name);
  });
});
