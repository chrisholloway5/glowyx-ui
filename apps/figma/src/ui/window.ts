/** The plugin's window: asks what to make, shows how far it is, and hands the kit's data to the main code. */
import type { KitHead } from "../kit.ts";
import type { Report } from "../make.ts";
import type { FromWindow, PartName, ToWindow } from "../talk.ts";
import { unpack } from "./unpack.ts";

const byId = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;

/** The parts of the kit, packed, by their names. */
const parts = JSON.parse(byId("kit").textContent ?? "{}") as Record<string, string>;
const send = (message: FromWindow) => parent.postMessage({ pluginMessage: message }, "*");
const go = byId<HTMLButtonElement>("go");
let working = false;

function show(is: "choice" | "outcome"): void {
  byId("choice").hidden = is !== "choice";
  byId("outcome").hidden = is !== "outcome";
}

function setWorking(now: boolean): void {
  working = now;
  byId("working").hidden = !now;
  for (const id of ["parts", "plan"]) byId<HTMLFieldSetElement>(id).disabled = now;
  go.textContent = now ? "Stop" : "Make the kit";
  go.className = now ? "plain" : "";
  go.disabled = false;
}

function row(value: string, title: string, count: number): HTMLLabelElement {
  const label = document.createElement("label");
  const box = document.createElement("input");
  Object.assign(box, { type: "checkbox", name: "part", value, checked: true });
  const words = document.createElement("span");
  words.textContent = title;
  const number = document.createElement("span");
  number.className = "quiet";
  number.textContent = count.toLocaleString("en");
  label.append(box, words, number);
  return label;
}

function offer(head: KitHead): void {
  byId("version").textContent = head.version;
  const icons = head.icons.reduce((sum, { count }) => sum + count, 0);
  byId("parts").append(
    ...(icons > 0 ? [row("icons", "Icons", icons)] : []),
    ...head.categories
      .filter(({ components }) => components.length > 0)
      .map(({ id, title, components }) => row(`category:${id}`, title, components.length)),
  );
  const all = byId<HTMLInputElement>("all");
  const boxes = [...byId("parts").querySelectorAll<HTMLInputElement>("[name=part]")];
  all.addEventListener("change", () => {
    for (const box of boxes) box.checked = all.checked;
  });
  byId("parts").addEventListener("change", () => {
    const chosen = boxes.filter(({ checked }) => checked).length;
    all.checked = chosen === boxes.length;
    all.indeterminate = chosen > 0 && chosen < boxes.length;
  });
  go.disabled = false;
}

function tell({ icons, components, drawn, kept, notes, stopped }: Report): void {
  const made = `${components.toLocaleString("en")} components and ${icons.toLocaleString("en")} icons are up to date.`;
  const how = `Of all their variants, ${drawn.toLocaleString("en")} were drawn and ${kept.toLocaleString("en")} were right already.`;
  byId("summary").textContent =
    `${stopped ? "Stopped. Run it again to go on. " : ""}${made} ${how}`;
  byId("notes").replaceChildren(
    ...notes.map((note) => {
      const item = document.createElement("li");
      item.textContent = note;
      return item;
    }),
  );
  show("outcome");
  byId("outcome").focus();
}

async function start(): Promise<void> {
  const head = (await unpack(parts.head ?? "")) as KitHead;
  offer(head);
  go.addEventListener("click", () => {
    if (working) {
      go.disabled = true;
      send({ is: "stop" });
      return;
    }
    if (byId("choice").hidden) {
      show("choice");
      go.textContent = "Make the kit";
      return;
    }
    const chosen = new Set(new FormData(byId<HTMLFormElement>("choice")).getAll("part"));
    const components = head.categories
      .filter(({ id }) => chosen.has(`category:${id}`))
      .flatMap(({ components }) => components);
    setWorking(true);
    const { checked: dark } = byId<HTMLInputElement>("dark");
    send({ is: "make", wish: { icons: chosen.has("icons"), components, dark } });
  });
}

async function give(name: PartName): Promise<void> {
  const packed = parts[name];
  if (packed === undefined) {
    send({ is: "missing", name, why: `"${name}" isn't in the kit` });
    return;
  }
  try {
    send({ is: "part", name, data: await unpack(packed) });
  } catch (error) {
    send({ is: "missing", name, why: String(error) });
  }
}

window.onmessage = ({ data }: MessageEvent<{ pluginMessage?: ToWindow }>) => {
  const message = data.pluginMessage;
  if (message?.is === "need") void give(message.name);
  if (message?.is === "step") {
    byId<HTMLProgressElement>("share").value = message.share;
    byId("step").textContent = message.what;
  }
  if (message?.is === "failed") {
    setWorking(false);
    byId("summary").textContent = `The kit could not be made: ${message.why}`;
    byId("notes").replaceChildren();
    show("outcome");
    go.textContent = "Back";
  }
  if (message?.is === "done") {
    setWorking(false);
    tell(message.report);
    go.textContent = "Back";
  }
};

start().catch((error: unknown) => {
  byId("summary").textContent = `The kit in this window can't be read: ${String(error)}`;
  show("outcome");
});
