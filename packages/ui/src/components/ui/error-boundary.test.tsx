import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { Component, type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ErrorBoundary, ErrorFallback, useErrorBoundary } from "./error-boundary.js";

let broken: { error: unknown } | null = null;
const reload = vi.fn();

beforeEach(() => {
  broken = { error: new Error("No rows") };
  // React writes every error that a boundary has caught.
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("location", { ...window.location, reload });
  sessionStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  reload.mockClear();
});

function Chart({ children = "The chart" }: { children?: ReactNode }) {
  if (broken) throw broken.error;
  return <p>{children}</p>;
}

/** Stands in for a framework that is told by a thrown error where to go. */
class Router extends Component<{ children: ReactNode }, { to?: string }> {
  override state: { to?: string } = {};
  static getDerivedStateFromError(error: { digest: string }) {
    return { to: error.digest };
  }
  override render() {
    return this.state.to ?? this.props.children;
  }
}

function Rows() {
  const { showBoundary } = useErrorBoundary();
  return (
    <button type="button" onClick={() => showBoundary(new Error("No rows"))}>
      Load
    </button>
  );
}

const retry = () => screen.getByRole("button", { name: "Try again" });

describe("ErrorBoundary", () => {
  it("leaves the rest of the page, and says it once", async () => {
    render(
      <main>
        <h1>Sales</h1>
        <ErrorBoundary>
          <Chart />
        </ErrorBoundary>
      </main>,
    );
    expect(screen.getByRole("heading", { name: "Sales" })).toBeInTheDocument();
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.getByRole("alert")).toHaveTextContent("This part couldn't be shown");
    await expectNoA11yViolations(document.body);
  });

  it("tries again, and tells the page to clear what made it crash", async () => {
    const onReset = vi.fn(() => {
      broken = null;
    });
    const { rerender } = render(
      <ErrorBoundary onReset={onReset}>
        <Chart />
      </ErrorBoundary>,
    );
    // Only onReset mends it, so it has to run before the children are drawn.
    fireEvent.click(retry());
    expect(screen.getByText("The chart")).toBeInTheDocument();
    expect(onReset).toHaveBeenCalledExactlyOnceWith({ reason: "retry" });
    rerender(
      <ErrorBoundary onReset={onReset}>
        <Chart>Another chart</Chart>
      </ErrorBoundary>,
    );
    expect(screen.getByText("Another chart")).toBeInTheDocument();
  });

  it("is healed by another of its resetKeys, but not by the ones it failed with", () => {
    const onReset = vi.fn();
    const page = (route: string) => (
      <StrictMode>
        <ErrorBoundary resetKeys={[route]} onReset={onReset}>
          <Chart>{route}</Chart>
        </ErrorBoundary>
      </StrictMode>
    );
    broken = null;
    const { rerender } = render(page("/a"));
    // The change of page is what breaks it.
    broken = { error: new Error("No rows") };
    rerender(page("/b"));
    broken = null;
    rerender(page("/b"));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    rerender(page("/c"));
    expect(screen.getByText("/c")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(onReset).toHaveBeenCalledExactlyOnceWith({ reason: "reset-keys" });
  });

  it("offers to reload when it fails again at once, and to try again when it held for a while", () => {
    vi.useFakeTimers();
    render(
      <ErrorBoundary>
        <Chart />
      </ErrorBoundary>,
    );
    vi.advanceTimersByTime(5000);
    fireEvent.click(retry());
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Reload the page" }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("gives the error to onError, and shows the id that returns", () => {
    const onError = vi.fn(() => "7f3a");
    render(
      <ErrorBoundary onError={onError}>
        <Chart />
      </ErrorBoundary>,
    );
    expect(onError).toHaveBeenCalledExactlyOnceWith(broken?.error, {
      componentStack: expect.stringContaining("Chart"),
    });
    expect(screen.getByText("7f3a")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy the error ID" })).toBeInTheDocument();
  });

  it.each([
    ["a text", "No rows"],
    ["undefined", undefined],
    ["null", null],
    ["an object that holds itself", Object.assign(Object.create(null), { toString: 1 })],
  ])("takes %s that was thrown", (_, error) => {
    broken = { error };
    render(
      <ErrorBoundary>
        <Chart />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("lets a framework's redirect through, and shows a server's error with a number", () => {
    const onError = vi.fn();
    const page = (
      <Router>
        <ErrorBoundary onError={onError}>
          <Chart />
        </ErrorBoundary>
      </Router>
    );
    broken = {
      error: Object.assign(new Error("NEXT_REDIRECT"), {
        digest: "NEXT_REDIRECT;replace;/in;307;",
      }),
    };
    const { container, unmount } = render(page);
    expect(container).toHaveTextContent("NEXT_REDIRECT;replace;/in;307;");
    expect(onError).not.toHaveBeenCalled();
    unmount();
    broken = { error: Object.assign(new Error("Hidden"), { digest: "2338412917" }) };
    render(page);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  describe("when a file of the app is gone", () => {
    beforeEach(() => {
      broken = {
        error: new TypeError("Failed to fetch dynamically imported module: /assets/chart.js"),
      };
    });
    const page = (scope: "page" | "section") => (
      <ErrorBoundary scope={scope}>
        <Chart />
      </ErrorBoundary>
    );

    it("reloads the page by itself, once only", () => {
      const { unmount } = render(page("page"));
      expect(reload).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("heading", { name: "There is a new version" })).toBeInTheDocument();
      unmount();
      // The reloaded page lacks the file as well.
      render(page("page"));
      expect(reload).toHaveBeenCalledTimes(1);
      fireEvent.click(screen.getByRole("button", { name: "Reload the page" }));
      expect(reload).toHaveBeenCalledTimes(2);
    });

    it("leaves it to a press when only a section is missing", () => {
      render(page("section"));
      expect(reload).not.toHaveBeenCalled();
      expect(screen.getByRole("alert")).toHaveTextContent("There is a new version");
    });

    it("doesn't reload where it can't remember that it did", () => {
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("Blocked");
      });
      render(page("page"));
      expect(reload).not.toHaveBeenCalled();
    });

    it("speaks of no new version while there is no network", () => {
      vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
      render(page("page"));
      expect(reload).not.toHaveBeenCalled();
      expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument();
    });
  });

  describe("the focus", () => {
    it("goes to the fallback when it was inside, and back to what returns", async () => {
      const user = userEvent.setup();
      render(
        <>
          <ErrorBoundary>
            <Rows />
          </ErrorBoundary>
          <button type="button">After</button>
        </>,
      );
      await user.click(screen.getByRole("button", { name: "Load" }));
      const fallback = document.querySelector("[data-slot=error-fallback]");
      expect(fallback).toHaveFocus();
      await user.tab();
      expect(retry()).toHaveFocus();
      await user.keyboard("{Enter}");
      expect(screen.getByText("Shown again")).toHaveFocus();
      await user.tab();
      expect(screen.getByRole("button", { name: "Load" })).toHaveFocus();
      expect(screen.queryByText("Shown again")).toBeNull();
    });

    it("goes to the next fallback when another try fails as well", async () => {
      const user = userEvent.setup();
      render(
        <ErrorBoundary>
          <Chart />
        </ErrorBoundary>,
      );
      act(() => retry().focus());
      await user.keyboard("{Enter}");
      expect(document.querySelector("[data-slot=error-fallback]")).toHaveFocus();
      await user.tab();
      expect(screen.getByRole("button", { name: "Reload the page" })).toHaveFocus();
    });

    it("stays where it is when it was elsewhere", () => {
      const page = (route: string) => (
        <>
          <input aria-label="Search" />
          <ErrorBoundary resetKeys={[route]}>
            <Chart />
          </ErrorBoundary>
        </>
      );
      broken = null;
      const { rerender } = render(page("/a"));
      act(() => screen.getByLabelText("Search").focus());
      broken = { error: new Error("No rows") };
      rerender(page("/a"));
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByLabelText("Search")).toHaveFocus();
      broken = null;
      rerender(page("/b"));
      expect(screen.getByLabelText("Search")).toHaveFocus();
    });

    it("goes to the heading of a whole page", async () => {
      render(
        <ErrorBoundary scope="page">
          <Chart />
        </ErrorBoundary>,
      );
      await waitFor(() =>
        expect(screen.getByRole("heading", { name: "Something went wrong" })).toHaveFocus(),
      );
      expect(screen.getByRole("link", { name: "Go to the start page" })).toHaveAttribute(
        "href",
        "/",
      );
    });
  });

  it("takes a fallback of your own, as a node or a function", () => {
    const { rerender } = render(
      <ErrorBoundary fallback={<ErrorFallback title="The chart is on a break" />}>
        <Chart />
      </ErrorBoundary>,
    );
    // It still knows how to try again.
    expect(retry()).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("The chart is on a break");
    rerender(
      <ErrorBoundary
        fallback={({ error, reset }) => (
          <button type="button" onClick={reset}>
            {(error as Error).message}
          </button>
        )}
      >
        <Chart />
      </ErrorBoundary>,
    );
    broken = null;
    fireEvent.click(screen.getByRole("button", { name: "No rows" }));
    expect(screen.getByText("The chart")).toBeInTheDocument();
  });

  it("renders its children on a server", () => {
    broken = null;
    expect(
      renderToString(
        <ErrorBoundary>
          <Chart />
        </ErrorBoundary>,
      ),
    ).toBe("<p>The chart</p>");
  });
});

describe("ErrorFallback", () => {
  it("has a button only when somebody can try again", () => {
    const onRetry = vi.fn();
    const { rerender } = render(<ErrorFallback />);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<ErrorFallback onRetry={onRetry} />);
    fireEvent.click(retry());
    expect(onRetry).toHaveBeenCalledExactlyOnceWith();
  });

  it("shows the details on demand, and none when told so", async () => {
    const error = new Error("No rows");
    const { rerender } = render(<ErrorFallback error={error} showDetails />);
    expect(screen.queryByText(/No rows/)).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByText(/No rows/)).toBeInTheDocument();
    rerender(<ErrorFallback error={error} showDetails={false} />);
    expect(screen.queryByRole("button", { name: "Details" })).toBeNull();
  });

  it("reports once, and says that it did", async () => {
    const error = new Error("No rows");
    const onReport = vi.fn(async () => {});
    render(<ErrorFallback error={error} eventId="7f3a" onReport={onReport} />);
    await userEvent.click(screen.getByRole("button", { name: "Report" }));
    const done = await screen.findByRole("button", { name: "Reported" });
    await userEvent.click(done);
    expect(onReport).toHaveBeenCalledExactlyOnceWith({ error, eventId: "7f3a" });
  });

  it("is one line with scope inline", async () => {
    render(<ErrorFallback scope="inline" onRetry={() => {}} showDetails error="x" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Error: Not available Try again");
    expect(screen.queryByRole("button", { name: "Details" })).toBeNull();
    await expectNoA11yViolations(document.body);
  });
});
