import { ShareActions, type ShareService } from "../../src/components/ui/share-actions.js";
import { ShareMenu } from "../../src/components/ui/share-menu.js";

const page = { url: "https://kelpworth.example/guides/tides", title: "Tides & currents" };
const harbour: ShareService = {
  id: "harbour",
  label: "Post on Harbour Social",
  icon: <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" />,
  href: (url) => `https://harbour.example/new?${new URLSearchParams({ link: url })}`,
};

/** A group with icons and one with words, and a text below that would show a jump. */
export function Rows() {
  return (
    <main>
      <ShareActions {...page} actions={["device", "copy", "email", harbour, "print"]} />
      <ShareActions {...page} show="text" size="md" />
      <p>After</p>
    </main>
  );
}

/** Two rows that know nothing of the page before React is there. */
export function Bare() {
  return (
    <main>
      <ShareActions />
      <ShareActions actions={["device"]} show="text" />
      <p>After</p>
    </main>
  );
}

export function InAMenu() {
  return <ShareMenu {...page} />;
}
