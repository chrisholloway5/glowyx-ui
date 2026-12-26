import { BackLink } from "glowyx-ui";

/** An entry of a list. The spec serves it at one address, and the list at another. */
export const Entry = () => (
  <main style={{ padding: 40 }}>
    <BackLink data-glowyx-back-link="" href="/items-fixture/back-link/list">
      Back to the list
    </BackLink>
    <h1 id="notes">An entry</h1>
    <a href="#notes">Notes</a>
  </main>
);

export const Narrow = () => (
  <main style={{ width: 200 }}>
    <BackLink data-glowyx-back-link="" href="/list" variant="button">
      Back to the list of all customers
    </BackLink>
  </main>
);

export const Icon = () => (
  <main style={{ padding: 40 }}>
    <BackLink data-glowyx-back-link="" href="/list" variant="icon">
      Back to the list
    </BackLink>
  </main>
);
