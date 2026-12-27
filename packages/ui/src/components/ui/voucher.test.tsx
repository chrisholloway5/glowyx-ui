import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Voucher,
  VoucherAction,
  type VoucherActionProps,
  VoucherCode,
  type VoucherProps,
  VoucherTerms,
  VoucherTitle,
  VoucherValue,
} from "./voucher.js";

function Coupon({
  code,
  action,
  ...props
}: VoucherProps & { code?: string; action?: VoucherActionProps }) {
  return (
    <Voucher currency="EUR" locale="en-GB" timeZone="Europe/Berlin" {...props}>
      <VoucherValue percent={15} />
      <VoucherTitle>Spring coats</VoucherTitle>
      <VoucherTerms>From €40, on coats only</VoucherTerms>
      <VoucherCode value={code} />
      <VoucherAction {...action} />
    </Voucher>
  );
}

const status = () => screen.getByRole("article").dataset.status;
const at = (moment: string) => vi.setSystemTime(new Date(moment));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  at("2027-05-10T12:00:00Z");
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Voucher", () => {
  it("is an article named by its worth and its title", () => {
    render(<Coupon until="2027-05-31" />);
    expect(screen.getByRole("article")).toHaveAccessibleName("15% off Spring coats");
    expect(screen.getByRole("heading", { level: 3, name: "Spring coats" })).toBeVisible();
    expect(screen.getByText("Until 31 May 2027")).toBeVisible();
  });

  it("holds to the end of its last day in the given zone", () => {
    // Half past eleven at night in Berlin, and already the next day in Tokyo.
    at("2027-05-31T21:30:00Z");
    const { rerender } = render(<Coupon until="2027-05-31" />);
    expect(status()).toBe("available");
    expect(screen.getByText("Ends today")).toBeVisible();
    rerender(<Coupon key="tokyo" until="2027-05-31" timeZone="Asia/Tokyo" />);
    expect(status()).toBe("expired");
    expect(screen.getByText("Expired on 31 May 2027")).toBeVisible();
  });

  it.each([
    ["2027-05-11", "Ends tomorrow"],
    ["2027-05-12", "Ends on Wednesday"],
    ["2027-05-13", "Until 13 May 2027"],
  ])("says of %s: %s", (until, words) => {
    render(<Coupon until={until} />);
    expect(screen.getByText(words)).toBeVisible();
  });

  it("says from when it counts before its first day", () => {
    render(<Coupon from="2027-06-01" until="2027-06-30" />);
    expect(screen.getByText("From 1 June 2027")).toBeVisible();
  });

  it("is drawn on a server without asking its clock, unless it is told the time", () => {
    expect(renderToString(<Coupon until="2027-05-01" />)).toContain('data-status="available"');
    expect(renderToString(<Coupon until="2027-05-01" now="2027-05-10T12:00:00Z" />)).toContain(
      'data-status="expired"',
    );
  });

  it("has no action and nothing to copy once it is over, and keeps its words", () => {
    const { rerender } = render(
      <Coupon status="used" code="SPRING15" action={{ onCollect: vi.fn(), href: "#coats" }} />,
    );
    expect(screen.getByText("Used")).toBeVisible();
    expect(screen.getByText("SPRING15")).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    rerender(<Coupon status="collected" until="2027-05-01" action={{ href: "#coats" }} />);
    expect(status()).toBe("expired");
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("warns when a coupon has no terms, and not when a gift card has none", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Coupon />);
    render(
      <Voucher kind="gift-card" currency="EUR">
        <VoucherValue amount="50" />
      </Voucher>,
    );
    expect(warn).not.toHaveBeenCalled();
    render(
      <Voucher>
        <VoucherValue percent={15} />
      </Voucher>,
    );
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("VoucherTerms"));
  });
});

describe("VoucherValue", () => {
  const worth = () => document.querySelector("[data-slot=voucher-worth]");
  it.each([
    [{ percent: 12.5 }, "12.5% off"],
    [{ percent: 100 }, "Free"],
    [{ amount: "10.00" }, "€10 off"],
    [{ children: "Free delivery" }, "Free delivery"],
  ])("writes %o as %s", (props, words) => {
    render(
      <Voucher currency="EUR" locale="en-GB">
        <VoucherValue {...props} />
        <VoucherTerms>For new customers</VoucherTerms>
      </Voucher>,
    );
    expect(worth()).toHaveTextContent(words);
  });

  it("says what is left on a gift card, and what it held", () => {
    const { rerender } = render(
      <Voucher kind="gift-card" currency="EUR" locale="en-GB">
        <VoucherValue amount="50.00" balance="32.50" />
      </Voucher>,
    );
    expect(worth()).toHaveTextContent("€32.50 left of €50");
    rerender(
      <Voucher kind="gift-card" currency="EUR" locale="en-GB">
        <VoucherValue amount="50.00" balance={50} />
      </Voucher>,
    );
    expect(worth()?.textContent).toBe("€50");
  });
});

describe("VoucherCode", () => {
  const card = (
    <Voucher kind="gift-card" currency="EUR">
      <VoucherValue amount="50" />
      <VoucherCode value="GIFT-9KQ2-4F2A">
        <svg role="img" aria-label="Code for the till" />
      </VoucherCode>
    </Voucher>
  );

  it("keeps the code of a gift card out of the page until it is asked for", async () => {
    const { container } = render(card);
    expect(container.innerHTML).not.toContain("9KQ2");
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText("Code ending in 4F2A")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show the code" }));
    expect(container).toHaveTextContent("GIFT-9KQ2-4F2A");
    expect(screen.getByRole("img")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Hide the code" }));
    expect(container.innerHTML).not.toContain("9KQ2");
  });

  it("copies the whole code while it is hidden", async () => {
    const user = userEvent.setup();
    render(card);
    await user.click(screen.getByRole("button", { name: "Copy the code" }));
    expect(await navigator.clipboard.readText()).toBe("GIFT-9KQ2-4F2A");
  });

  it("gives nothing of a short one away", () => {
    render(
      <Voucher kind="gift-card">
        <VoucherCode value="4F2A9" />
      </Voucher>,
    );
    expect(screen.getByText("Hidden code")).toBeInTheDocument();
    expect(screen.getByRole("article")).not.toHaveTextContent("F2A9");
  });
});

describe("VoucherTerms", () => {
  it("shows the first words always, and the rest behind a button", async () => {
    render(
      <Voucher>
        <VoucherTerms more="Not together with other offers.">From €40</VoucherTerms>
      </Voucher>,
    );
    expect(screen.getByText("From €40")).toBeVisible();
    const button = screen.getByRole("button", { name: "All terms" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Not together with other offers.")).toBeInTheDocument();
  });
});

describe("VoucherAction", () => {
  it("collects once for two presses, gives the code and says so", async () => {
    let answer: (value: { code: string }) => void = () => {};
    const onCollect = vi.fn(
      () =>
        new Promise<{ code: string }>((resolve) => {
          answer = resolve;
        }),
    );
    render(<Coupon action={{ onCollect }} />);
    const button = screen.getByRole("button", { name: "Collect" });
    await userEvent.dblClick(button);
    expect(onCollect).toHaveBeenCalledTimes(1);
    answer({ code: "SPRING15" });
    expect(await screen.findByText("SPRING15")).toBeVisible();
    expect(status()).toBe("collected");
    expect(screen.getByText("Collected")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Collect" })).toBeNull();
    // The button is gone, so the focus is where one goes on.
    expect(screen.getByRole("button", { name: "Copy the code" })).toHaveFocus();
    expect(await screen.findByText("Collected. Your code is SPRING15.")).toBeInTheDocument();
  });

  it("says in place why it was refused, and can be tried again", async () => {
    const onCollect = vi.fn().mockResolvedValueOnce({ error: "All 500 are gone." });
    render(<Coupon action={{ onCollect, children: "Get it" }} />);
    await userEvent.click(screen.getByRole("button", { name: "Get it" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("All 500 are gone."));
    expect(status()).toBe("available");
    await userEvent.click(screen.getByRole("button", { name: "Get it" }));
    await waitFor(() => expect(status()).toBe("collected"));
  });

  it("says that it could not be collected when the request fails", async () => {
    const onError = vi.fn();
    const reason = new Error("offline");
    render(<Coupon action={{ onCollect: () => Promise.reject(reason), onError }} />);
    await userEvent.click(screen.getByRole("button", { name: "Collect" }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Could not collect it. Try again."),
    );
    expect(onError).toHaveBeenCalledExactlyOnceWith(reason);
  });

  it("leads to the goods, at once or after collecting", async () => {
    const { unmount } = render(<Coupon action={{ href: "#coats", children: "See the coats" }} />);
    expect(screen.getByRole("link", { name: "See the coats" })).toHaveAttribute("href", "#coats");
    unmount();
    render(<Coupon action={{ href: "#coats", onCollect: () => {}, children: "Get it" }} />);
    expect(screen.queryByRole("link")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Get it" }));
    await waitFor(() => expect(screen.getByRole("link", { name: "Shop now" })).toHaveFocus());
  });
});
