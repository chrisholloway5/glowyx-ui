import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { AddressCard, AddressDisplay } from "./address-display.js";
import { RadioGroup } from "./radio-group.js";

const berlin = {
  name: "Hedwig Lindner",
  line1: "Kastanienallee 12",
  city: "Berlin",
  postalCode: "10435",
  country: "DE",
};
const bristol = {
  name: "Tom Ashby",
  line1: "4 Quayside Row",
  city: "Bristol",
  postalCode: "BS1 4ST",
  country: "GB",
};

const Show = (props: ComponentProps<typeof AddressDisplay>) => (
  <AddressDisplay data-testid="it" locale="en-US" {...props} />
);
const root = () => screen.getByTestId("it");
const lines = () =>
  [...document.querySelectorAll("[data-slot=address-display-line]")].map((one) => one.textContent);

describe("AddressDisplay", () => {
  it("writes a German and a British address in their order", () => {
    const { rerender } = render(<Show address={berlin} />);
    expect(lines()).toEqual(["Hedwig Lindner", "Kastanienallee 12", "10435 Berlin", "Germany"]);
    rerender(<Show address={bristol} />);
    expect(lines()).toEqual([
      "Tom Ashby",
      "4 Quayside Row",
      "Bristol",
      "BS1 4ST",
      "United Kingdom",
    ]);
  });

  it("leaves no empty line for missing parts", () => {
    render(<Show address={{ city: "Berlin", line2: "", country: "DE" }} />);
    expect(lines()).toEqual(["Berlin", "Germany"]);
  });

  it("leaves out the sender's country, and what is hidden", () => {
    const { rerender } = render(<Show address={berlin} from="DE" />);
    expect(lines()).toEqual(["Hedwig Lindner", "Kastanienallee 12", "10435 Berlin"]);
    rerender(<Show address={berlin} hide={["name", "country"]} />);
    expect(lines()).toEqual(["Kastanienallee 12", "10435 Berlin"]);
  });

  it("writes it on one line", () => {
    render(<Show address={berlin} layout="inline" from="DE" />);
    expect(root()).toHaveTextContent("Hedwig Lindner, Kastanienallee 12, 10435 Berlin");
    expect(lines()).toHaveLength(1);
  });

  it("keeps a postcode in one piece, and finds it behind the same digits", () => {
    render(<Show address={{ ...bristol, line1: "BS1 4ST House" }} />);
    const postcodes = document.querySelectorAll("[data-slot=address-display-postcode]");
    expect(postcodes).toHaveLength(1);
    expect(postcodes[0]).toHaveClass("whitespace-nowrap");
    expect(postcodes[0]?.closest("[data-slot=address-display-line]")).toHaveTextContent(
      /^BS1 4ST$/,
    );
  });

  it("gives each line its own direction", () => {
    const cairo = { name: "ليلى منصور", line1: "12 شارع النيل", city: "القاهرة", country: "EG" };
    render(<Show address={cairo} />);
    const all = [...document.querySelectorAll("[data-slot=address-display-line]")];
    expect(all.every((line) => line.firstElementChild?.tagName === "BDI")).toBe(true);
  });

  it("copies the lines only", async () => {
    const user = userEvent.setup();
    render(<Show address={berlin} from="DE" copyable />);
    await user.click(screen.getByRole("button", { name: "Copy address" }));
    expect(await navigator.clipboard.readText()).toBe(
      "Hedwig Lindner\nKastanienallee 12\n10435 Berlin",
    );
  });

  it.each([null, undefined, { country: "" }])("shows a dash for %s", (address) => {
    const { rerender } = render(<Show address={address} copyable />);
    expect(root()).toHaveTextContent("–No address");
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<Show address={address} fallback="Not given yet" />);
    expect(root()).toHaveTextContent(/^Not given yet$/);
  });

  it("renders on a server, and takes a ref and classes", () => {
    expect(renderToString(<AddressDisplay address={berlin} />)).toContain("Germany");
    const ref = createRef<HTMLSpanElement>();
    render(<AddressDisplay ref={ref} data-testid="it" address={berlin} className="text-lg" />);
    expect(ref.current).toBe(root());
    expect(root()).toHaveClass("text-lg");
  });
});

function Choose({ onEdit }: { onEdit?: () => void }) {
  return (
    <RadioGroup aria-label="Deliver to" defaultValue="work">
      <AddressCard
        value="home"
        title="Home"
        badge="Default"
        address={berlin}
        from="DE"
        onEdit={onEdit}
        onRemove={() => {}}
        copyable
        warning="Is the flat missing?"
      />
      <AddressCard value="work" title="Work" address={bristol} locale="en-US" />
    </RadioGroup>
  );
}

describe("AddressCard", () => {
  const home = () => screen.getByRole("radio", { name: /^Home/ });

  it("is a group named by its title when there is nothing to choose", async () => {
    const { container } = render(
      <AddressCard title="Home" address={berlin} locale="en-US" onRemove={() => {}} />,
    );
    expect(screen.getByRole("group", { name: "Home" })).toHaveTextContent("Kastanienallee 12");
    expect(screen.getByRole("button", { name: "Remove Home" })).toBeVisible();
    expect(screen.queryByRole("radio")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("is a radio button named by title and address", async () => {
    const { container } = render(<Choose onEdit={() => {}} />);
    expect(home()).toHaveAccessibleName(
      "Home Default Hedwig Lindner Kastanienallee 12 10435 Berlin",
    );
    expect(home()).toHaveAccessibleDescription(/Is the flat missing\?/);
    await expectNoA11yViolations(container);
  });

  it("is chosen by a press anywhere, also with a warning", () => {
    render(<Choose />);
    fireEvent.click(screen.getByText("Kastanienallee 12"));
    expect(home()).toBeChecked();
  });

  it("isn't chosen by a press on Edit", async () => {
    const onEdit = vi.fn();
    render(<Choose onEdit={onEdit} />);
    await userEvent.click(screen.getByRole("button", { name: "Edit Home" }));
    expect(onEdit).toHaveBeenCalledOnce();
    await waitFor(() => expect(home()).not.toBeChecked());
  });

  it("offers no copy of an address with nothing in it", () => {
    render(<AddressCard title="Home" address={{ country: "" }} copyable />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("names its buttons by the person when it has no title", () => {
    render(<AddressCard address={berlin} onEdit={() => {}} onRemove={() => {}} />);
    expect(screen.getByRole("button", { name: "Edit Hedwig Lindner" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Remove Hedwig Lindner" })).toBeVisible();
  });
});
