import { addressField, useAddressState } from "glowyx-ui";
import { useEffect, useState } from "react";

const fields = {
  q: addressField.text(),
  tab: addressField.choice(["list", "map"], "list"),
  page: addressField.integer(1),
};

/** A list with a search, two tabs, a page, and a link that a router of the app follows. */
export function List() {
  const [{ q, tab, page }, setState] = useAddressState(fields, { resets: { page: ["q"] } });
  return (
    <>
      <input aria-label="Search" value={q} onChange={(e) => setState({ q: e.target.value })} />
      <button type="button" onClick={() => setState({ tab: "map" }, { history: "push" })}>
        Map
      </button>
      <button type="button" onClick={() => setState({ page: page + 1 })}>
        Next page
      </button>
      <a
        href="?q=elm"
        onClick={(event) => {
          event.preventDefault();
          history.pushState(null, "", event.currentTarget.href);
        }}
      >
        Elm
      </a>
      <output>{`${q || "all"} ${tab} ${page}`}</output>
    </>
  );
}

/** A router that is slow, and keeps what it knows for itself. */
export function Router() {
  const [asked, setAsked] = useState<string>();
  useEffect(() => {
    if (asked === undefined) return;
    const timer = setTimeout(() => history.pushState(null, "", asked || location.pathname), 300);
    return () => clearTimeout(timer);
  }, [asked]);
  const [{ page }, setState] = useAddressState(fields, { history: "push", navigate: setAsked });
  return (
    <>
      <button type="button" onClick={() => setState({ page: page + 1 })}>
        Next page
      </button>
      <output>{page}</output>
    </>
  );
}
