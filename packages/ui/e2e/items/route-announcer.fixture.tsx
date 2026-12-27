import {
  MobileNav,
  MobileNavContent,
  MobileNavLink,
  MobileNavList,
  MobileNavTrigger,
  RouteAnnouncer,
  type RouteAnnouncerProps,
} from "glowyx-ui";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

/** A small router of the kind that apps have: the path of the address, and links that change it. */
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
};
const first = "/items-fixture/route-announcer/";
const usePage = () =>
  useSyncExternalStore(
    subscribe,
    () => (location.pathname.startsWith(first) ? "/" : location.pathname),
    () => "/",
  );
const goTo = (href: string) => {
  history.pushState(null, "", href);
  for (const listener of listeners) listener();
};

function Link({ href = "", ...props }: ComponentProps<"a">) {
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        props.onClick?.(event);
        event.preventDefault();
        goTo(href);
      }}
    />
  );
}

const Gap = () => <div style={{ height: 1500 }} />;

function Page({ path }: { path: string }) {
  useEffect(() => {
    document.title = `Title of ${path}`;
  }, [path]);
  return (
    <>
      <h1>Page {path}</h1>
      <Gap />
      <h2 id="refunds">Refunds</h2>
      <Link href="/prices">To the prices</Link> <Link href="/help#refunds">To the refunds</Link>{" "}
      <Link href="/slow">To the slow page</Link> <Link href="/form">To the form</Link>
      <Gap />
    </>
  );
}

function Slow() {
  const [isLoaded, setLoaded] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), 300);
    return () => clearTimeout(timer);
  }, []);
  return isLoaded ? (
    <>
      <h1>The slow page</h1>
      <a href="/next">Next in the slow page</a>
      <button type="button">After the link</button>
    </>
  ) : (
    <p>Loading</p>
  );
}

function App({ header, ...props }: Partial<RouteAnnouncerProps> & { header?: ReactNode }) {
  const path = usePage();
  return (
    <div data-glowyx-route-announcer="">
      <RouteAnnouncer path={path} {...props} />
      <header>{header ?? <a href="/start">In the header</a>}</header>
      <main key={path}>
        {path === "/slow" ? (
          <Slow />
        ) : path === "/form" ? (
          <>
            <h1>The form</h1>
            {/* biome-ignore lint/a11y/noAutofocus: that is what this is about */}
            <input aria-label="Email" autoFocus />
          </>
        ) : (
          <Page path={path} />
        )}
      </main>
    </div>
  );
}

export const Plain = () => <App />;
export const ToTheTop = () => <App scroll="top" />;
export const Spoken = () => <App focus="none" />;
export const Phone = () => (
  <App
    header={
      <MobileNav>
        <MobileNavTrigger />
        <MobileNavContent>
          <MobileNavList>
            <MobileNavLink href="/prices" render={<Link />}>
              Prices
            </MobileNavLink>
          </MobileNavList>
        </MobileNavContent>
      </MobileNav>
    }
  />
);
