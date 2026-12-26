"use client";

import {
  AppShell,
  AppShellBody,
  AppShellHeader,
  AppShellMain,
  type AppShellProps,
  BottomNav,
  BottomNavItem,
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsPage,
  BreadcrumbsSeparator,
  Button,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
  CommandPalette,
  CommandPaletteContent,
  CommandPaletteTrigger,
  ConnectionNotice,
  type ConnectionNoticeProps,
  IconButton,
  Indicator,
  MenuLinkItem,
  MenuSeparator,
  NavList,
  NavListBadge,
  NavListGroup,
  NavListIcon,
  NavListItem,
  NavListLink,
  RouteAnnouncer,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarTrigger,
  UserMenu,
  UserMenuContent,
  UserMenuHeader,
  UserMenuSignOut,
  type UserMenuSignOutProps,
  UserMenuTrigger,
  useAnnounce,
  useSidebar,
  useSteadyPending,
  WorkspaceSwitcher,
  WorkspaceSwitcherContent,
  type WorkspaceSwitcherProps,
  WorkspaceSwitcherTrigger,
} from "glowyx-ui";
import { BellIcon, CircleHelpIcon, UserRoundIcon, XIcon } from "lucide-react";
import { Fragment, type ReactNode, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  type NavEntry,
  type NavGroup,
  type Notice,
  counts as ourCounts,
  help as ourHelp,
  hint as ourHint,
  labels as ourLabels,
  locale as ourLocale,
  nav as ourNav,
  notices as ourNotices,
  person as ourPerson,
  samplePage as ourSamplePage,
  workspaces as ourWorkspaces,
  type Workspace,
} from "./shell-sidebar-data";
import type { ShellSidebarNotices } from "./shell-sidebar-notices";

type Labels = typeof ourLabels;

export interface ShellSidebarProps
  extends Omit<AppShellProps, "children" | "layout" | "open" | "skipLabel" | "title"> {
  /** The page. */
  children?: ReactNode;
  /** The address of the open page, such as "/jobs/412". Its entry is marked, and so is that of the page above it. */
  path?: string;
  /** The name of the open page, where it has no entry of its own. */
  title?: string;
  /** The pages between its entry and this one. */
  trail?: readonly { label: string; href: string }[];
  nav?: readonly NavGroup[];
  counts?: Readonly<Record<string, number | null>>;
  /** What the person may do. Entries that need another right are left out, and groups without any entry. Default: all. */
  rights?: readonly string[];
  workspaces?: readonly Workspace[];
  /** The `id` of the one that is open. Default: the first, and then the one that somebody chose. */
  workspace?: string;
  onWorkspaceChange?: WorkspaceSwitcherProps["onValueChange"];
  person?: { name: string; email?: string; image?: string };
  profileHref?: string;
  onSignOut?: UserMenuSignOutProps["onSignOut"];
  help?: { label: string; href: string } | null;
  hint?: typeof ourHint | null;
  /** Called when somebody closes the hint. Remember it, and give `hint={null}` from then on. */
  onHintClose?: (() => void) | undefined;
  notices?: readonly Notice[];
  /** How many have come since the bell was last opened. Default: those that are unread. */
  unseen?: number | undefined;
  onSeen?: (() => void) | undefined;
  /** How to find out whether your server answers. Without it only the browser says when it is offline. */
  ping?: ConnectionNoticeProps["ping"];
  samplePage?: typeof ourSamplePage;
  /** The level of the sample page's heading. */
  headingLevel?: 1 | 2 | 3;
  labels?: Partial<Labels>;
  locale?: string;
}

/** The entry whose page is open, or lies above the open one: of several that fit, the longest. */
function entryOf(nav: readonly NavGroup[], path: string): NavEntry | undefined {
  const address = path.split(/[?#]/, 1)[0] ?? "";
  return nav
    .flatMap(({ entries }) => entries)
    .filter(({ href }) => address === href || address.startsWith(`${href.replace(/\/$/, "")}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

/** The frame of an app: a sidebar with every page, a slim header, and on a phone a bar at the foot. */
export function ShellSidebar({
  children,
  path = "/today",
  title,
  trail = [],
  nav = ourNav,
  counts = ourCounts,
  rights,
  workspaces = ourWorkspaces,
  workspace,
  onWorkspaceChange,
  person = ourPerson,
  profileHref = "/profile",
  onSignOut = () => {},
  help = ourHelp,
  hint = ourHint,
  onHintClose,
  notices = ourNotices,
  unseen,
  onSeen,
  ping,
  samplePage = ourSamplePage,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  saveAs = "shell",
  ...props
}: ShellSidebarProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const allowed = nav
    .map((group) => ({
      ...group,
      entries: group.entries.filter(({ right }) => !right || !rights || rights.includes(right)),
    }))
    .filter(({ entries }) => entries.length > 0);
  const entries = allowed.flatMap((group) => group.entries);
  const current = entryOf(allowed, path);
  const name = title ?? current?.label ?? "";
  const above = [
    ...(current && (title || trail.length > 0) && title !== current.label ? [current] : []),
    ...trail,
  ];
  const countOf = ({ count }: NavEntry) => (count && counts[count]) || null;

  return (
    <CommandPalette>
      <AppShell saveAs={saveAs} skipLabel={labels.skip} {...props}>
        <AppShellHeader className="gap-2 border-border border-b">
          <FoldButton labels={labels} />
          <Breadcrumbs label={labels.trail} className="min-w-0 flex-1 max-lg:hidden">
            <BreadcrumbsList>
              {above.map(({ label, href }) => (
                <Fragment key={href}>
                  <BreadcrumbsItem>
                    <BreadcrumbsLink href={href}>{label}</BreadcrumbsLink>
                  </BreadcrumbsItem>
                  <BreadcrumbsSeparator />
                </Fragment>
              ))}
              <BreadcrumbsItem>
                <BreadcrumbsPage>{name}</BreadcrumbsPage>
              </BreadcrumbsItem>
            </BreadcrumbsList>
          </Breadcrumbs>
          {/* The page's heading says it to a screen reader. */}
          <span aria-hidden="true" className="min-w-0 flex-1 truncate font-semibold lg:hidden">
            {name}
          </span>
          <CommandPaletteTrigger variant="icon" label={labels.search} className="lg:hidden" />
          <Bell notices={notices} unseen={unseen} onSeen={onSeen} labels={labels} />
        </AppShellHeader>
        <AppShellBody>
          <Sidebar
            label={labels.sidebar}
            closeLabel={labels.closeMenu}
            folds="icons"
            drawerBelow="lg"
          >
            <SidebarHeader>
              <WorkspaceSwitcher
                items={workspaces}
                // Without a word from the page about which one is open, it is the one that was chosen.
                {...(workspace && onWorkspaceChange
                  ? { value: workspace }
                  : { defaultValue: workspace ?? workspaces[0]?.id })}
                onValueChange={onWorkspaceChange}
                labels={{
                  trigger: labels.workspace,
                  placeholder: labels.chooseWorkspace,
                  search: labels.findWorkspace,
                  empty: labels.noWorkspace,
                  results: labels.workspacesFound,
                }}
              >
                <WorkspaceSwitcherTrigger />
                <WorkspaceSwitcherContent />
              </WorkspaceSwitcher>
              <CommandPaletteTrigger
                size="sm"
                label={labels.search}
                className="w-full group-data-folded/sidebar:hidden"
              />
              <CommandPaletteTrigger
                variant="icon"
                size="sm"
                label={labels.search}
                className="hidden group-data-folded/sidebar:inline-flex"
              />
            </SidebarHeader>
            <Pages path={path}>
              <NavList label={labels.nav} path={path}>
                {allowed.map((group) => (
                  <NavListGroup key={group.label} label={group.label}>
                    {group.entries.map((entry) => {
                      const count = countOf(entry);
                      return (
                        <NavListItem key={entry.label}>
                          <NavListLink href={entry.href}>
                            <NavListIcon>{entry.icon}</NavListIcon>
                            {entry.label}
                            {count && (
                              <NavListBadge
                                value={count}
                                label={entry.countLabel?.(count)}
                                locale={locale}
                              />
                            )}
                          </NavListLink>
                        </NavListItem>
                      );
                    })}
                  </NavListGroup>
                ))}
              </NavList>
              <Hint hint={hint} onClose={onHintClose} label={labels.closeHint} />
            </Pages>
            <SidebarFooter>
              {help && (
                // One link is no part of the page that a screen reader has to list.
                <NavList label={help.label} path={path} role="group" render={<div />}>
                  <NavListItem>
                    <NavListLink href={help.href}>
                      <NavListIcon>
                        <CircleHelpIcon />
                      </NavListIcon>
                      {help.label}
                    </NavListLink>
                  </NavListItem>
                </NavList>
              )}
              <UserMenu {...person} label={labels.account}>
                <UserMenuTrigger variant="row" />
                <UserMenuContent>
                  <UserMenuHeader />
                  <MenuSeparator />
                  <MenuLinkItem href={profileHref}>
                    <UserRoundIcon /> {labels.profile}
                  </MenuLinkItem>
                  <MenuSeparator />
                  <UserMenuSignOut onSignOut={onSignOut} pendingLabel={labels.signingOut}>
                    {labels.signOut}
                  </UserMenuSignOut>
                </UserMenuContent>
              </UserMenu>
            </SidebarFooter>
          </Sidebar>
          <AppShellMain>
            {children ?? <SamplePage {...samplePage} headingLevel={headingLevel} />}
          </AppShellMain>
        </AppShellBody>
        <BottomNav
          label={labels.bar}
          path={path}
          hideFrom="lg"
          className="col-span-full row-start-3"
        >
          {entries
            .filter(({ inBar }) => inBar)
            .slice(0, 5)
            .map((entry) => {
              const count = countOf(entry);
              return (
                <BottomNavItem
                  key={entry.label}
                  href={entry.href}
                  label={entry.label}
                  icon={entry.icon}
                  badge={count}
                  badgeLabel={count ? entry.countLabel?.(count) : undefined}
                />
              );
            })}
        </BottomNav>
        <ConnectionNotice ping={ping} labels={labels.connection} />
        <RouteAnnouncer path={path} />
      </AppShell>
      <CommandPaletteContent<NavEntry>
        items={entries}
        title={labels.searchTitle}
        closeLabel={labels.closeSearch}
      >
        <CommandInput placeholder={labels.searchHint} />
        <CommandList<NavEntry>>
          {(entry) => (
            <CommandItem render={<a href={entry.href} />}>
              {entry.icon}
              <CommandItemText />
            </CommandItem>
          )}
        </CommandList>
        <CommandEmpty>{labels.searchEmpty}</CommandEmpty>
      </CommandPaletteContent>
    </CommandPalette>
  );
}

/** Folds the sidebar beside the page. In a narrow window it opens the drawer. */
function FoldButton({ labels }: { labels: Labels }) {
  const { open, drawer } = useSidebar("main");
  return <SidebarTrigger label={drawer ? labels.openMenu : open ? labels.fold : labels.unfold} />;
}

/** The part of the sidebar that scrolls. It begins where the open page is in sight. */
function Pages({ path, children }: { path: string; children: ReactNode }) {
  const { drawerOpen } = useSidebar("main");
  const box = useRef<HTMLElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another page, or a drawer that opens, is when to look
  useEffect(() => {
    // Which of the links is the current one is settled a moment after they are there.
    const frame = requestAnimationFrame(() => {
      const link = box.current?.querySelector("[aria-current]");
      if (!box.current || !link) return;
      const around = box.current.getBoundingClientRect();
      const { top, bottom } = link.getBoundingClientRect();
      if (top < around.top || bottom > around.bottom) {
        // Not by scrollIntoView(), which would move the page as well.
        box.current.scrollTop += (top + bottom - around.top - around.bottom) / 2;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [path, drawerOpen]);
  return <SidebarContent ref={box}>{children}</SidebarContent>;
}

interface HintProps extends Pick<ShellSidebarProps, "hint"> {
  onClose?: (() => void) | undefined;
  /** Names the button that closes it. */
  label: string;
}

/** What is left to set up, until somebody closes it. It scrolls with the pages: they need the room more. */
function Hint({ hint, onClose, label }: HintProps) {
  const [closed, setClosed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  if (!hint || closed) return null;
  function close() {
    // The button goes with the hint. The last page above it takes the focus.
    const pages = box.current?.previousElementSibling?.querySelectorAll("a");
    pages?.[pages.length - 1]?.focus();
    setClosed(true);
    onClose?.();
  }
  return (
    <div
      ref={box}
      className="wrap-break-word relative mt-auto rounded-lg border border-border bg-card px-3 py-2.5 text-card-foreground text-sm group-data-folded/sidebar:hidden"
    >
      <p className="pe-7 font-medium">{hint.title}</p>
      <p className="mt-1 text-muted-foreground">
        {hint.text}{" "}
        <a
          href={hint.link.href}
          className="rounded-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2"
        >
          {hint.link.label}
        </a>
      </p>
      <IconButton label={label} size="sm" onClick={close} className="absolute end-1 top-1">
        <XIcon />
      </IconButton>
    </div>
  );
}

interface BellProps extends Pick<ShellSidebarProps, "unseen" | "onSeen"> {
  notices: readonly Notice[];
  labels: Labels;
}

/**
 * The number on a bell. The list behind it weighs as much as a third of all else here, and on most days nobody
 * opens it: it comes with the first press.
 */
function Bell({ notices, unseen, onSeen, labels }: BellProps) {
  const [seen, setSeen] = useState<readonly string[]>([]);
  const [marks, setMarks] = useState<Readonly<Record<string, boolean>>>({});
  const [List, setList] = useState<typeof ShellSidebarNotices | null>(null);
  const [isLoading, setLoading] = useState(false);
  const isSlow = useSteadyPending(isLoading);
  const button = useRef<HTMLButtonElement>(null);
  const { announce, region } = useAnnounce();
  const count = unseen ?? notices.filter(({ id, unread }) => unread && !seen.includes(id)).length;

  const before = useRef(count);
  useEffect(() => {
    // The list says it by itself, once it is there.
    if (!List && count > before.current) announce(labels.noticesCame(count));
    before.current = count;
  });

  async function open() {
    if (isLoading) return;
    const { activeElement } = document;
    setLoading(true);
    try {
      const loaded = await import("./shell-sidebar-notices");
      const isStill = document.activeElement === activeElement;
      const hadFocus = isStill && activeElement === button.current;
      // Its own bell takes the place of this one, and gets the press.
      flushSync(() => setList(() => loaded.ShellSidebarNotices));
      if (hadFocus) button.current?.focus({ preventScroll: true });
      // Nobody who has gone on to something else is called back.
      if (isStill) button.current?.click();
    } catch {
      // As without a network. The next press tries again.
      announce(labels.noticesLost);
      setLoading(false);
    }
  }

  if (List) {
    return (
      <List
        button={button}
        notices={notices.map((one) => ({ ...one, unread: marks[one.id] ?? one.unread }))}
        count={count}
        onUnreadChange={(id, unread) => setMarks((last) => ({ ...last, [id]: unread }))}
        onSeen={() => {
          setSeen(notices.map(({ id }) => id));
          onSeen?.();
        }}
        labels={labels}
      />
    );
  }
  return (
    <>
      <Indicator label="" count={count}>
        <Button
          ref={button}
          variant="ghost"
          size="icon"
          aria-label={count ? labels.noticesNew(count) : labels.notices}
          aria-haspopup="dialog"
          aria-expanded={false}
          loading={isSlow}
          onClick={open}
        >
          <BellIcon />
        </Button>
      </Indicator>
      {region}
    </>
  );
}

/** A page to look at the frame with. It goes when yours comes. */
function SamplePage({
  title,
  text,
  jobs,
  headingLevel,
}: typeof ourSamplePage & { headingLevel: 1 | 2 | 3 }) {
  const Heading = `h${headingLevel}` as "h1";
  return (
    <div className="wrap-break-word @container max-w-5xl">
      <Heading className="font-semibold text-2xl tracking-tight">{title}</Heading>
      <p className="mt-1 text-muted-foreground">{text}</p>
      <ul
        // Safari takes a list without bullets for none.
        // biome-ignore lint/a11y/noRedundantRoles: see above
        role="list"
        className="mt-6 divide-y divide-border rounded-xl border border-border bg-card text-card-foreground"
      >
        {jobs.map((job) => (
          <li
            key={job.time}
            className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-3 px-4 py-3 @md:grid-cols-[3.25rem_minmax(0,1fr)_auto] @md:items-center"
          >
            <bdi className="text-muted-foreground text-sm/6 tabular-nums">{job.time}</bdi>
            <div className="min-w-0">
              <a
                href={job.href}
                className="rounded-sm font-medium underline-offset-4 hover:underline focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2"
              >
                {job.what}
              </a>
              <p className="text-muted-foreground text-sm">{job.whose}</p>
            </div>
            <p className="text-sm @max-md:col-start-2 @max-md:mt-1">{job.state}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
