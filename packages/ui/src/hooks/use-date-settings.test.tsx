import { act, render, renderHook, screen } from "@testing-library/react";
import { memo, type ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it, onTestFinished, vi } from "vitest";
import {
  type DateSettings,
  DateSettingsProvider,
  type DateSettingsProviderProps,
  useDateSettings,
} from "./use-date-settings.js";

const within =
  (outer: DateSettingsProviderProps = {}, inner: DateSettingsProviderProps = {}) =>
  ({ children }: { children: ReactNode }) => (
    <DateSettingsProvider {...outer}>
      <DateSettingsProvider {...inner}>{children}</DateSettingsProvider>
    </DateSettingsProvider>
  );

const settingsOf = (
  own: DateSettings,
  outer?: DateSettingsProviderProps,
  inner?: DateSettingsProviderProps,
) => renderHook(() => useDateSettings(own), { wrapper: within(outer, inner) }).result.current;

const drawn = vi.fn();
const Calendar = memo(function Calendar() {
  drawn();
  return <p>{useDateSettings().labels.today}</p>;
});

function Probe() {
  const { locale, timeZone, weekStartsOn, hourCycle } = useDateSettings();
  return <p>{[String(locale), timeZone, weekStartsOn, hourCycle].join(" ")}</p>;
}

it("works without a provider, by the locale and the environment", () => {
  expect(settingsOf({ locale: "en-GB" })).toMatchObject({
    locale: "en-GB",
    weekStartsOn: 1,
    weekend: [6, 0],
    hourCycle: 24,
    timeZone: new Intl.DateTimeFormat().resolvedOptions().timeZone,
    now: undefined,
    system: undefined,
    labels: { nextMonth: "Next month" },
  });
  expect(settingsOf({ locale: "ar-EG" })).toMatchObject({
    weekStartsOn: 6,
    weekend: [5, 6],
    hourCycle: 12,
  });
});

it("lets a component's own prop win over the provider, and the provider over the locale", () => {
  const provider = { locale: "en-US", weekStartsOn: 1, hourCycle: 24 } as const;
  expect(settingsOf({}, provider)).toMatchObject(provider);
  expect(settingsOf({ weekStartsOn: 6, locale: "en-CA" }, provider)).toMatchObject({
    locale: "en-CA",
    weekStartsOn: 6,
    hourCycle: 24,
  });
  // A prop that is handed on without a value says nothing.
  expect(settingsOf({ weekStartsOn: undefined }, provider).weekStartsOn).toBe(1);
});

it("merges nested providers key by key", () => {
  const settings = settingsOf(
    { labels: { clear: "Leeren" } },
    { locale: "de-DE", timeZone: "Europe/Berlin", labels: { today: "Heute", to: "bis" } },
    { timeZone: "Asia/Tokyo", labels: { to: "–", today: undefined } },
  );
  expect(settings).toMatchObject({ locale: "de-DE", timeZone: "Asia/Tokyo", weekStartsOn: 1 });
  expect(settings.labels).toMatchObject({ today: "Heute", to: "–", clear: "Leeren" });
});

it("fills single missing labels with English", () => {
  const { labels } = settingsOf({}, { labels: { week: (week) => `KW ${week}` } });
  expect(labels.week(52)).toBe("KW 52");
  expect(labels.previousMonth).toBe("Previous month");
  expect(labels.range("1 May", "3 May")).toBe("1 May to 3 May");
  expect(labels.changeDate("1 May")).toBe("Change date, 1 May");
});

it("does not render its children's calendars again for an equal inline object", () => {
  drawn.mockClear();
  const page = (today: string, now = 0) => (
    <DateSettingsProvider
      locale={new Intl.Locale("de-DE")}
      now={new Date(now)}
      weekend={[6, 0]}
      labels={{ today }}
    >
      <Calendar />
    </DateSettingsProvider>
  );
  const { rerender } = render(page("Heute"));
  rerender(page("Heute"));
  rerender(page("Heute"));
  expect(drawn).toHaveBeenCalledTimes(1);
  rerender(page("Jetzt"));
  expect(drawn).toHaveBeenCalledTimes(2);
  expect(screen.getByText("Jetzt")).toBeInTheDocument();
  rerender(page("Jetzt", 1));
  expect(drawn).toHaveBeenCalledTimes(3);
});

it("gives the same object while a component's own props say the same", () => {
  const { result, rerender } = renderHook(
    ({ today }) => useDateSettings({ locale: ["de-DE", "en"], labels: { today } }),
    { initialProps: { today: "Heute" } },
  );
  const first = result.current;
  rerender({ today: "Heute" });
  expect(result.current).toBe(first);
  rerender({ today: "Jetzt" });
  expect(result.current.labels.today).toBe("Jetzt");
});

it("sees a setting that takes the place of an undefined one", () => {
  const { result, rerender } = renderHook((own: DateSettings) => useDateSettings(own), {
    initialProps: { timeZone: undefined, hourCycle: 24 } as DateSettings,
  });
  rerender({ hourCycle: 24, locale: "de-DE" });
  expect(result.current.locale).toBe("de-DE");
});

it("takes a function written in the render without going round in circles", () => {
  const { result, rerender } = renderHook(
    ({ word }) => useDateSettings({ labels: { week: (week) => `${word} ${week}` } }),
    { initialProps: { word: "KW" } },
  );
  rerender({ word: "Woche" });
  expect(result.current.labels.week(1)).toBe("Woche 1");
});

it("hydrates without a mismatch when nothing is given", async () => {
  const page = (
    <DateSettingsProvider>
      <Probe />
    </DateSettingsProvider>
  );
  const box = document.body.appendChild(document.createElement("div"));
  box.innerHTML = renderToString(page);
  expect(box).toHaveTextContent("en-US UTC 0 12");
  const onRecoverableError = vi.fn();
  const root = await act(async () => hydrateRoot(box, page, { onRecoverableError }));
  onTestFinished(() => {
    act(() => root.unmount());
    box.remove();
  });
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(box).toHaveTextContent(
    `undefined ${new Intl.DateTimeFormat().resolvedOptions().timeZone}`,
  );
});
