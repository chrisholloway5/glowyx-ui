import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { AccessListLink } from "./access-list-link.js";

const rights = [
  { id: "view", label: "Can view" },
  { id: "edit", label: "Can edit" },
];
const url = "https://example.com/f/1";

describe("AccessListLink", () => {
  it("opens and closes the link, and shows its address only while open", async () => {
    const onLinkChange = vi.fn();
    const { rerender } = render(
      <AccessListLink link={{ right: null, url }} rights={rights} onLinkChange={onLinkChange} />,
    );
    expect(screen.queryByDisplayValue(url)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("combobox", { name: "Anyone with the link" }));
    await userEvent.click(await screen.findByRole("option", { name: "Can view" }));
    expect(onLinkChange).toHaveBeenLastCalledWith({ right: "view", url });
    rerender(
      <AccessListLink
        link={{ right: "view", url, until: "2027-05-03" }}
        rights={rights}
        onLinkChange={onLinkChange}
        locale="en-US"
      />,
    );
    expect(screen.getByDisplayValue(url)).toBeInTheDocument();
    expect(screen.getByText("until May 3")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("switch", { name: "Ask for a password" }));
    expect(onLinkChange).toHaveBeenLastCalledWith({
      right: "view",
      url,
      until: "2027-05-03",
      password: true,
    });
  });

  it("keeps the focus when the link is closed from outside", () => {
    const { rerender } = render(<AccessListLink link={{ right: "view", url }} rights={rights} />);
    screen.getByRole("switch").focus();
    rerender(<AccessListLink link={{ right: null, url }} rights={rights} />);
    expect(screen.getByRole("combobox")).toHaveFocus();
  });

  it("says a refusal", async () => {
    render(
      <AccessListLink
        link={{ right: "view", url }}
        rights={rights}
        onLinkChange={async () => {
          throw new Error("Links are off for this company");
        }}
      />,
    );
    await userEvent.click(screen.getByRole("switch"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Links are off for this company");
  });

  it("renders on a server, passes axe, merges className last and forwards ref", async () => {
    const link = { right: "view", url };
    expect(renderToString(<AccessListLink link={link} rights={rights} />)).toContain("link");
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <AccessListLink ref={ref} className="opacity-90" link={link} rights={rights} />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-90");
    await expectNoA11yViolations(document.body);
  });
});
