import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { type ReactElement, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { sampleNow } from "../../lib/sample-series.js";
import {
  Dashboard,
  DashboardActions,
  DashboardCard,
  DashboardCardHeader,
  DashboardDescription,
  DashboardFreshness,
  type DashboardFreshnessProps,
  DashboardGrid,
  DashboardHeader,
  type DashboardProps,
  type DashboardStatus,
  DashboardTitle,
  useDashboard,
  useDashboardNow,
} from "./dashboard-parts.js";
import { LoadStateEmpty } from "./load-state.js";

const NOW = Date.parse("2026-12-24T13:00:00Z");
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
/** Long enough for a state to show, and then for what is said of it. In steps, as each sets new timers. */
const settle = async () => {
  for (let step = 0; step < 8; step++) await pass(200);
};
/** The warning that the eye sees. */
const warning = () => document.querySelector("[data-slot=inline-message-text]");

/** What the regions for screen readers hold. */
const said = () =>
  [...document.querySelectorAll("[data-slot=announcer]")]
    .map((region) => region.textContent)
    .filter(Boolean);

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function Page({
  freshness,
  children,
  ...props
}: DashboardProps & { freshness?: DashboardFreshnessProps }) {
  return (
    <Dashboard locale="en-US" timeZone="UTC" {...props}>
      <DashboardHeader>
        <DashboardTitle>Repairs</DashboardTitle>
        <DashboardDescription>The workshop in December</DashboardDescription>
        {freshness && <DashboardFreshness {...freshness} />}
        <DashboardActions>
          <button type="button">New job</button>
        </DashboardActions>
      </DashboardHeader>
      <DashboardGrid>
        {children ?? (
          <>
            <DashboardCard title="Income">1,204</DashboardCard>
            <DashboardCard title="Jobs">31</DashboardCard>
          </>
        )}
      </DashboardGrid>
    </Dashboard>
  );
}

const Note = (props: DashboardFreshnessProps) => (
  <Dashboard locale="en-US" timeZone="UTC">
    <DashboardFreshness {...props} />
  </Dashboard>
);

function Settings() {
  const { locale, currency, timeZone, cardLevel, density } = useDashboard();
  return <p>{[locale, currency, timeZone, cardLevel, density].join(" ")}</p>;
}

const Status = () => <p>{`status: ${useDashboard().status}`}</p>;

function Clock() {
  return <p>{new Date(useDashboardNow() ?? 0).toISOString()}</p>;
}

const refreshButton = () => screen.getByRole("button", { name: "Refresh" });

describe("headings and landmarks", () => {
  it("puts the cards' headings one below the dashboard's", () => {
    const { rerender } = render(<Page />);
    expect(screen.getByRole("heading", { level: 1, name: "Repairs" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(2);
    rerender(<Page headingLevel={2} />);
    expect(screen.getByRole("heading", { level: 2, name: "Repairs" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2);
  });

  it("adds no landmark, and has nothing that axe finds", async () => {
    const { container } = render(<Page freshness={{ updatedAt: NOW, onRefresh: () => {} }} />);
    expect(container.querySelectorAll("section")).toHaveLength(2);
    for (const role of ["region", "main", "banner"]) expect(screen.queryByRole(role)).toBeNull();
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });
});

describe("settings", () => {
  it("hands one language, currency and zone to everything inside", () => {
    render(
      <Dashboard
        locale="de"
        currency="EUR"
        timeZone="Europe/Berlin"
        density="compact"
        headingLevel={2}
      >
        <Settings />
      </Dashboard>,
    );
    expect(screen.getByText("de EUR Europe/Berlin 3 compact")).toBeInTheDocument();
  });

  it("has a clock that stands still for the samples and goes on otherwise", async () => {
    const { unmount } = render(
      <Dashboard now={sampleNow}>
        <Clock />
      </Dashboard>,
    );
    await pass(5 * MINUTE);
    expect(screen.getByText(new Date(sampleNow).toISOString())).toBeInTheDocument();
    unmount();
    render(
      <Dashboard now={NOW}>
        <Clock />
      </Dashboard>,
    );
    await pass(5 * MINUTE);
    expect(screen.getByText("2026-12-24T13:10:00.000Z")).toBeInTheDocument();
  });
});

describe("a card", () => {
  it("works alone, outside a dashboard", () => {
    render(
      <DashboardCard title="Income" description="In December" footer={<a href="/income">All</a>}>
        1,204
      </DashboardCard>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Income" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All" })).toBeInTheDocument();
  });

  it("keeps a head of your own while its content loads", async () => {
    render(
      <DashboardCard status="loading" label="Income">
        <DashboardCardHeader>
          <h2>Income by day</h2>
        </DashboardCardHeader>
        <p>1,204</p>
      </DashboardCard>,
    );
    await pass(300);
    expect(screen.getByRole("heading", { name: "Income by day" })).toBeInTheDocument();
    expect(screen.queryByText("1,204")).toBeNull();
  });

  it("brings neither surface nor state when it is bare", () => {
    const { container } = render(
      <DashboardCard bare span={8}>
        <p>A chart panel</p>
      </DashboardCard>,
    );
    const card = container.firstElementChild as HTMLElement;
    expect(card.children).toHaveLength(1);
    expect(card).not.toHaveClass("border");
    expect(card.style.getPropertyValue("--glowyx-dashboard-span")).toBe("8");
  });

  it("takes an empty state in your own words from among its children", () => {
    render(
      <DashboardCard title="Returns" isEmpty>
        <LoadStateEmpty>Nothing came back this week.</LoadStateEmpty>
        <p>A list</p>
      </DashboardCard>,
    );
    expect(screen.getByText("Nothing came back this week.")).toBeInTheDocument();
    expect(screen.queryByText("No returns")).toBeNull();
    expect(screen.queryByText("A list")).toBeNull();
  });

  it("fails alone, and is tried again alone", async () => {
    const all = vi.fn();
    const one = vi.fn();
    render(
      <Page onRetry={all}>
        <DashboardCard title="Income">1,204</DashboardCard>
        <DashboardCard title="Jobs" status="error" error="The till is offline." onRetry={one} />
      </Page>,
    );
    expect(screen.getByText("1,204")).toBeInTheDocument();
    expect(screen.getByText("The till is offline.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(one).toHaveBeenCalledTimes(1);
    expect(all).not.toHaveBeenCalled();
  });
});

describe("the state of all", () => {
  it("says once that everything is loaded, whatever the number of cards", async () => {
    const { rerender } = render(<Page status="loading" />);
    await settle();
    expect(screen.queryByText("1,204")).toBeNull();
    rerender(<Page status="ready" />);
    await settle();
    expect(screen.getByText("1,204")).toBeInTheDocument();
    expect(said()).toEqual(["Figures loaded"]);
  });

  it("says once what failed, with one button for all cards", async () => {
    const onRetry = vi.fn();
    const props = { onRetry, error: "The server is away." };
    const { rerender } = render(<Page status="loading" {...props} />);
    await settle();
    rerender(<Page status="error" {...props} />);
    await settle();
    expect(screen.getAllByText("Could not be loaded")).toHaveLength(2);
    expect(screen.getAllByText("The server is away.")).toHaveLength(1);
    expect(said()).toEqual(["Figures could not be loaded"]);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("leaves the old figures alone while they are refreshed and when that fails", async () => {
    const { rerender, container } = render(<Page />);
    rerender(<Page status="refreshing" />);
    await settle();
    expect(container.querySelector("[data-slot=load-state-bar]")).toBeNull();
    rerender(<Page status="error" onRetry={() => {}} />);
    expect(screen.getByText("1,204")).toBeInTheDocument();
    expect(screen.queryByText("Could not be loaded")).toBeNull();
    // Without a freshness note somebody has to say it.
    expect(screen.getAllByRole("button", { name: "Try again" })).toHaveLength(1);
  });

  it("leaves it to the freshness note that a refresh failed", async () => {
    const freshness = { updatedAt: NOW - 14 * MINUTE };
    const onRetry = vi.fn();
    const { rerender } = render(<Page freshness={freshness} onRetry={onRetry} />);
    rerender(<Page freshness={freshness} onRetry={onRetry} status="refreshing" />);
    rerender(<Page freshness={freshness} onRetry={onRetry} status="error" />);
    await settle();
    const words = "Could not be refreshed. Updated 14 minutes ago";
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(said()).toEqual([words]);
    // It doesn't flicker while it is tried again.
    rerender(<Page freshness={freshness} onRetry={onRetry} status="refreshing" />);
    expect(warning()).toHaveTextContent(words);
    await settle();
    fireEvent.click(refreshButton());
    expect(onRetry).not.toHaveBeenCalled();
    rerender(<Page freshness={{ updatedAt: NOW }} onRetry={onRetry} />);
    expect(warning()).toBeNull();
  });

  it("says a failed refresh in one place also when nothing can be pressed", async () => {
    const freshness = { updatedAt: NOW - 14 * MINUTE };
    const { rerender } = render(<Page freshness={freshness} />);
    rerender(<Page freshness={freshness} status="error" />);
    await settle();
    expect(document.querySelectorAll("[data-slot=inline-message]")).toHaveLength(1);
    expect(warning()).toHaveTextContent("Could not be refreshed. Updated 14 minutes ago");
    expect(said()).toHaveLength(1);
  });

  it("tells a card of your own that the old figures still stand", () => {
    const page = (status: DashboardStatus) => (
      <Page status={status}>
        <DashboardCard bare>
          <Status />
        </DashboardCard>
      </Page>
    );
    const { rerender, unmount } = render(page("ready"));
    rerender(page("error"));
    expect(screen.getByText("status: ready")).toBeInTheDocument();
    unmount();
    render(page("error"));
    expect(screen.getByText("status: error")).toBeInTheDocument();
  });

  it("knows of no old figures when a failed load is tried again as a refresh", () => {
    const { rerender } = render(<Page status="error" />);
    for (const status of ["refreshing", "error"] as const) {
      rerender(<Page status={status} />);
      expect(screen.getAllByText("Could not be loaded")).toHaveLength(2);
      expect(screen.queryByText("1,204")).toBeNull();
    }
    rerender(<Page status="ready" />);
    expect(screen.getByText("1,204")).toBeInTheDocument();
  });
});

describe("freshness", () => {
  it("goes on by itself, warns after stale and says so once", async () => {
    render(<Note updatedAt={NOW - 2 * MINUTE} stale={5 * MINUTE} />);
    expect(screen.getByText("Updated 2 minutes ago")).toBeInTheDocument();
    await pass(MINUTE);
    expect(screen.getByText("Updated 3 minutes ago")).toBeInTheDocument();
    expect(said()).toEqual([]);
    await pass(2 * MINUTE);
    await settle();
    expect(said()).toEqual(["Out of date: updated 5 minutes ago"]);
    await pass(10_000);
    expect(said()).toEqual([]);
    await pass(HOUR);
    expect(said()).toEqual([]);
  });

  it("is quiet about figures that were old from the start", async () => {
    render(<Note updatedAt={NOW - 2 * HOUR} stale={HOUR} />);
    await pass(1000);
    expect(screen.getByText("Out of date: updated 2 hours ago")).toBeInTheDocument();
    expect(said()).toEqual([]);
  });

  it("warns after three rounds that brought nothing, when only every is given", async () => {
    render(<Note updatedAt={NOW} every={MINUTE} />);
    await pass(2 * MINUTE);
    expect(screen.queryByText(/Out of date/)).toBeNull();
    await pass(MINUTE);
    expect(screen.getByText(/Out of date/)).toBeInTheDocument();
  });

  it("never says that something was updated in the future", () => {
    render(<Note updatedAt={NOW + 5 * MINUTE} />);
    expect(screen.getByText("Updated now")).toBeInTheDocument();
  });

  it("draws no words without a time, and no button without a way to refresh", () => {
    render(<Note updatedAt={null} />);
    expect(screen.queryByText(/Updated/)).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("speaks after a press, and not after a refresh by itself", async () => {
    const onRefresh = vi.fn(() => new Promise((done) => setTimeout(done, 300)));
    render(<Note updatedAt={NOW} every={MINUTE} stale={HOUR} onRefresh={onRefresh} />);
    await pass(MINUTE);
    await settle();
    expect(onRefresh).toHaveBeenLastCalledWith({ reason: "interval" });
    expect(said()).toEqual([]);

    fireEvent.click(refreshButton());
    fireEvent.click(refreshButton());
    expect(onRefresh).toHaveBeenCalledTimes(2);
    expect(onRefresh).toHaveBeenLastCalledWith({ reason: "press" });
    expect(refreshButton()).toHaveAttribute("aria-busy", "true");
    await settle();
    expect(refreshButton()).not.toHaveAttribute("aria-busy");
    expect(said()).toEqual(["Up to date"]);
  });

  it("speaks after a press on a refresh that is over at once", async () => {
    const { rerender } = render(<Note updatedAt={NOW - HOUR} onRefresh={() => {}} />);
    fireEvent.click(refreshButton());
    rerender(<Note updatedAt={NOW} onRefresh={() => {}} />);
    await pass(600);
    expect(said()).toEqual(["Up to date"]);
  });

  it("says that a promise failed, until newer figures are there", async () => {
    // The error is the caller's to hear as well, so it stays uncaught.
    const heard = vi.fn();
    process.on("unhandledRejection", heard);
    const onRefresh = () => Promise.reject(new Error("Offline"));
    const { rerender } = render(<Note updatedAt={NOW} onRefresh={onRefresh} />);
    fireEvent.click(refreshButton());
    await settle();
    expect(said()).toEqual(["Could not be refreshed. Updated now"]);
    rerender(<Note updatedAt={NOW + 500} onRefresh={onRefresh} />);
    expect(warning()).toBeNull();
    vi.useRealTimers();
    await new Promise((done) => setTimeout(done, 5));
    process.off("unhandledRejection", heard);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("speaks another language", () => {
    render(
      <Dashboard locale="de" timeZone="UTC">
        <DashboardFreshness
          updatedAt={NOW - 2 * MINUTE}
          labels={{ updated: (time) => `Stand: ${time}` }}
        />
      </Dashboard>,
    );
    expect(screen.getByText("Stand: vor 2 Minuten")).toBeInTheDocument();
  });
});

describe("on a server", () => {
  const hydrate = async (element: ReactElement) => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(<StrictMode>{element}</StrictMode>);
    const note = () => within(box).getByText(/pdated/).textContent;
    const before = note();
    const root = await act(async () => hydrateRoot(box, <StrictMode>{element}</StrictMode>));
    const after = note();
    act(() => root.unmount());
    box.remove();
    expect(errors).not.toHaveBeenCalled();
    return [before, after];
  };

  it("writes the same as the browser at another time of day", async () => {
    // The samples: 18 June, looked at in December.
    const updatedAt = Date.parse(sampleNow) - 2 * MINUTE;
    const freshness = { updatedAt, stale: HOUR };
    expect(await hydrate(<Page now={sampleNow} freshness={freshness} />)).toEqual([
      "Updated 2 minutes ago",
      "Updated 2 minutes ago",
    ]);
  });

  it("goes on with the visitor's clock, or writes the date when it has no time", async () => {
    const freshness = { updatedAt: NOW - 2 * MINUTE };
    expect(await hydrate(<Page now={NOW - MINUTE} freshness={freshness} />)).toEqual([
      "Updated 1 minute ago",
      "Updated 2 minutes ago",
    ]);
    const [before, after] = await hydrate(<Page freshness={freshness} />);
    expect(before?.replace(/\s/g, " ")).toBe("Updated Dec 24, 2026, 12:58 PM");
    expect(after).toBe("Updated 2 minutes ago");
  });
});
