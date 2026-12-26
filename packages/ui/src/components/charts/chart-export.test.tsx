import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode, type RefObject } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AreaChart } from "./area-chart.js";
import {
  ChartExport,
  type ChartExportProps,
  type UseChartExportOptions,
  useChartExport,
} from "./chart-export.js";
import { LinearGauge } from "./linear-gauge.js";

const mocks = vi.hoisted(() => ({
  downloadFile: vi.fn((_file: Blob, _name: string) => {}),
  copyText: vi.fn(async (_text: string) => true),
  chartToSvg: vi.fn((_chart: Element, _options?: object) => "<svg/>"),
  svgToPng: vi.fn(async (_svg: string) => new Blob(["png"], { type: "image/png" })),
}));
vi.mock("../../lib/download-file.js", () => ({ downloadFile: mocks.downloadFile }));
vi.mock("../../lib/copy-text.js", () => ({ copyText: mocks.copyText }));
vi.mock("../../lib/chart-export-png.js", () => ({ svgToPng: mocks.svgToPng }));
vi.mock("../../lib/chart-export-svg.js", async (original) => ({
  ...(await original<object>()),
  chartToSvg: mocks.chartToSvg,
}));

const rows = [
  { month: "Jan", sales: 1840.5, by: { a: 1 } },
  { month: "Feb", sales: 1987, by: { a: 2 } },
];
const table =
  "<table><tr><th>month</th><th>Sales</th></tr><tr><th>Jan</th><td>$1,841</td></tr></table>";
/** What a chart is to its button: a named figure, with a table. */
const figure = (name: string, ref?: RefObject<HTMLElement | null>) => (
  <figure
    ref={ref as RefObject<HTMLElement>}
    data-slot="chart"
    aria-label={name}
    // biome-ignore lint/security/noDangerouslySetInnerHtml: the text is written above
    dangerouslySetInnerHTML={{ __html: table }}
  />
);
const text = (file: Blob | undefined) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsText(file ?? new Blob());
  });
const saved = () => mocks.downloadFile.mock.lastCall;
const trigger = () => screen.getByRole("button", { name: "Export chart" });
const pick = async (name: string | RegExp) => {
  await userEvent.click(trigger());
  await userEvent.click(await screen.findByRole("menuitem", { name }));
};
const show = (props: ChartExportProps = {}, beside: ReactNode = figure("Sales by month")) =>
  render(
    <section>
      <header>
        <ChartExport {...props} />
      </header>
      {beside}
    </section>,
  );

const write = vi.fn(async (_items: unknown[]) => {});
class Item {
  constructor(readonly types: Record<string, Promise<Blob>>) {}
}
/** Gives the page a clipboard that takes pictures, which jsdom has none of. */
const allowPictures = () => {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { write } });
  vi.stubGlobal("ClipboardItem", Item);
};

beforeEach(() => {
  for (const mock of Object.values(mocks)) mock.mockClear();
  write.mockClear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "clipboard");
});

describe("ChartExport", () => {
  it("offers three files, and saves the picture of the chart beside it under its name", async () => {
    show();
    await userEvent.click(trigger());
    const items = await screen.findAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Download imagePNG",
      "Download vector imageSVG",
      "Download dataCSV",
    ]);
    await userEvent.click(items[0] as HTMLElement);
    await waitFor(() => expect(saved()?.[1]).toBe("sales-by-month.png"));
    expect(mocks.chartToSvg.mock.lastCall?.[0]).toBe(screen.getByRole("figure"));
    expect(mocks.chartToSvg.mock.lastCall?.[1]).toMatchObject({ scale: 2 });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(await screen.findByText("Saved as sales-by-month.png")).toBeInTheDocument();
  });

  it("shows a tick for two seconds", async () => {
    show();
    const icon = () => trigger().querySelector("svg")?.getAttribute("class");
    const before = icon();
    await pick(/vector/);
    await waitFor(() => expect(icon()).toContain("lucide-check"));
    // Fake timers would stop the menu's own, for the tests after this one too.
    await waitFor(() => expect(icon()).toBe(before), { timeout: 4000 });
  });

  it("takes the chart that `target` names, and the look of the picture", async () => {
    const other = createRef<HTMLElement>();
    show(
      { target: other, background: "transparent", source: "Us", title: "Two", include: ["title"] },
      <>
        {figure("One")}
        {figure("Other", other)}
      </>,
    );
    await pick(/vector/);
    await waitFor(() => expect(saved()?.[1]).toBe("two.svg"));
    expect(mocks.chartToSvg.mock.lastCall).toEqual([
      other.current,
      { background: "transparent", include: ["title"], source: "Us", title: "Two" },
    ]);
  });

  it("writes the rows it is given, without fields a cell can't hold", async () => {
    show({ data: rows, fileName: "mine" });
    await pick(/Download data/);
    await waitFor(() => expect(saved()?.[1]).toBe("mine.csv"));
    // A FileReader takes the byte order mark away.
    expect(await text(saved()?.[0])).toBe("month,sales\r\nJan,1840.5\r\nFeb,1987\r\n");
  });

  it("writes the columns it is given, and else the chart's table", async () => {
    const { rerender } = render(
      <section>
        <ChartExport
          data={rows}
          columns={[{ label: "In thousands", value: (row) => row.sales / 1000 }]}
        />
        {figure("Sales")}
      </section>,
    );
    await pick(/Download data/);
    await waitFor(() => expect(saved()).toBeDefined());
    expect(await text(saved()?.[0])).toBe("In thousands\r\n1.8405\r\n1.987\r\n");
    mocks.downloadFile.mockClear();
    rerender(
      <section>
        <ChartExport />
        {figure("Sales")}
      </section>,
    );
    await pick(/Download data/);
    await waitFor(() => expect(saved()).toBeDefined());
    expect(await text(saved()?.[0])).toBe('month,Sales\r\nJan,"$1,841"\r\n');
  });

  it("inside a chart it has the raw numbers of the series that show, and its place above", async () => {
    render(
      <AreaChart
        data={rows}
        index="month"
        series={[{ key: "sales", label: "Sales" }]}
        label="Sales"
        format={{ style: "currency", currency: "USD" }}
        locale="en-US"
      >
        <ChartExport formats={["csv"]} />
      </AreaChart>,
    );
    await pick(/Download data/);
    await waitFor(() => expect(saved()?.[1]).toBe("sales.csv"));
    expect(await text(saved()?.[0])).toBe("month,Sales\r\nJan,1840.5\r\nFeb,1987\r\n");
  });

  it("copies the rows with tabs, and the picture where the browser can", async () => {
    allowPictures();
    show({ data: rows, formats: ["copy-image", "copy-data"] });
    await pick("Copy data");
    await waitFor(() => expect(mocks.copyText).toHaveBeenCalled());
    expect(mocks.copyText.mock.lastCall?.[0]).toMatch(/^month\tsales\r?\nJan\t1840.5/);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await pick("Copy image");
    await waitFor(() => expect(write).toHaveBeenCalled());
    const [item] = (write.mock.lastCall?.[0] ?? []) as Item[];
    expect((await item?.types["image/png"])?.type).toBe("image/png");
  });

  it("offers no copy of the picture where the browser can't", async () => {
    show({ formats: ["copy-image", "copy-data"] });
    await userEvent.click(trigger());
    expect(await screen.findAllByRole("menuitem")).toHaveLength(1);
  });

  it("stays open and says so when it fails, and tells you why", async () => {
    const onExportError = vi.fn();
    const reason = new Error("too large");
    mocks.svgToPng.mockRejectedValueOnce(reason);
    show({ onExportError, labels: { failed: "Didn't work" } });
    await pick(/Download image/);
    await waitFor(() => expect(onExportError).toHaveBeenCalledWith(reason, "png"));
    expect(screen.getByRole("menu")).toHaveTextContent("Didn't work");
    expect(mocks.downloadFile).not.toHaveBeenCalled();
    // The next try starts anew.
    await userEvent.click(screen.getByRole("menuitem", { name: /Download image/ }));
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(saved()?.[1]).toBe("sales-by-month.png");
  });

  it("prints the chart alone", async () => {
    const print = vi.fn();
    vi.stubGlobal("print", print);
    show({ formats: ["print"] });
    await pick("Print");
    await waitFor(() => expect(print).toHaveBeenCalled());
  });

  it("passes by a figure that is no chart, such as a code block above it", async () => {
    show(
      {},
      <>
        <figure data-slot="code-block" aria-label="Code" />
        <figure data-slot="figure" aria-label="Around">
          {figure("Sales")}
        </figure>
      </>,
    );
    await pick(/vector/);
    await waitFor(() => expect(saved()?.[1]).toBe("sales.svg"));
  });

  it("finds a gauge, which is no figure", async () => {
    show({}, <LinearGauge value={70} label="Disk space" />);
    await pick(/vector/);
    await waitFor(() => expect(saved()?.[1]).toBe("disk-space.svg"));
  });

  it("saves one file for a double press", async () => {
    let finish = (_: Blob) => {};
    mocks.svgToPng.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    show();
    await userEvent.click(trigger());
    await userEvent.dblClick(await screen.findByRole("menuitem", { name: /Download image/ }));
    await act(async () => finish(new Blob()));
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(mocks.svgToPng).toHaveBeenCalledTimes(1);
    expect(mocks.downloadFile).toHaveBeenCalledTimes(1);
  });

  it("says that it failed when the menu is opened again, if it was closed meanwhile", async () => {
    let fail = (_: Error) => {};
    mocks.svgToPng.mockReturnValueOnce(
      new Promise((_, reject) => {
        fail = reject;
      }),
    );
    show();
    await pick(/Download image/);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await act(async () => fail(new Error("too large")));
    await waitFor(() =>
      expect(trigger().querySelector("svg")?.getAttribute("class")).toContain("triangle-alert"),
    );
    await userEvent.click(trigger());
    expect(await screen.findByRole("menu")).toHaveTextContent(/couldn't be exported/);
    // Read once, it is gone.
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await userEvent.click(trigger());
    expect(await screen.findByRole("menu")).not.toHaveTextContent(/couldn't be exported/);
  });

  it("renders on a server that knows no navigator", () => {
    vi.stubGlobal("navigator", undefined);
    expect(renderToString(<ChartExport formats={["copy-image"]} />)).toContain("chart-export");
  });

  it("stands where `container` says", () => {
    const place = document.body.appendChild(document.createElement("div"));
    show({ container: place });
    expect(place).toContainElement(trigger());
    place.remove();
  });

  it("passes on what a button takes, and speaks another language", () => {
    const ref = createRef<HTMLButtonElement>();
    show({
      ref,
      trigger: "text",
      disabled: true,
      className: "mt-2",
      labels: { trigger: "Diagramm speichern", text: "Speichern" },
    });
    const button = screen.getByRole("button", { name: "Diagramm speichern" });
    expect(button).toBe(ref.current);
    expect(button).toHaveTextContent("Speichern");
    expect(button).toHaveClass("mt-2", "print:hidden");
    expect(button).toBeDisabled();
  });
});

describe("useChartExport", () => {
  const hook = (ref?: RefObject<Element | null>, options?: UseChartExportOptions) =>
    renderHook(() => useChartExport(ref, options)).result;

  it("hands over the file, and says while it is made", async () => {
    const chart = createRef<HTMLElement>();
    render(figure("Übersicht: März!", chart));
    let finish = (_: Blob) => {};
    mocks.svgToPng.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const result = hook(chart, { scale: 3 });
    let file: Promise<Blob> | undefined;
    act(() => {
      file = result.current.toBlob("png");
    });
    expect(result.current.pending).toBe(true);
    const png = new Blob();
    await act(async () => finish(png));
    expect(await file).toBe(png);
    expect(result.current.pending).toBe(false);
    expect(mocks.chartToSvg.mock.lastCall?.[1]).toEqual({ scale: 3 });
    await act(async () => expect(await result.current.download("svg")).toBe("übersicht-märz.svg"));
  });

  it("rejects without a chart, and without a clipboard", async () => {
    const result = hook(createRef<Element>());
    await act(async () => {
      await expect(result.current.toBlob("svg")).rejects.toThrow(/no chart to export/);
      await expect(result.current.copy("image")).rejects.toThrow(/can't copy a picture/);
    });
    mocks.copyText.mockResolvedValueOnce(false);
    const withRows = hook(undefined, { data: rows });
    await act(async () => {
      await expect(withRows.current.copy("data")).rejects.toThrow(/refused/);
    });
  });
});
