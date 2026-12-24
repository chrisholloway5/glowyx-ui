// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  Checkbox,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  NumberField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { drawnGuide } from "../site/drawn-guide.test-util";
import { SettingsForm } from "../snippets/late-values";
import { PublishButton } from "../snippets/stop-action";
import { PublishPanel } from "./publish-panel";

/** What Common tasks says. Most of it comes from Base UI: these fail if it changes. */

afterEach(cleanup);

const dialog = (
  onClick?: ComponentProps<typeof DialogTrigger>["onClick"],
  onOpenChange?: ComponentProps<typeof Dialog>["onOpenChange"],
) => (
  <Dialog onOpenChange={onOpenChange}>
    <DialogTrigger onClick={onClick}>Delete</DialogTrigger>
    <DialogContent>
      <DialogTitle>Delete the project?</DialogTitle>
    </DialogContent>
  </Dialog>
);
const press = () => act(async () => void fireEvent.click(screen.getByText("Delete")));

describe("stopping a component's own action", () => {
  it("takes preventBaseUIHandler, because preventDefault does nothing", async () => {
    render(dialog((event) => event.preventDefault()));
    await press();
    expect(screen.queryByRole("dialog")).not.toBeNull();
    cleanup();

    render(dialog((event) => event.preventBaseUIHandler()));
    await press();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("takes details.cancel() in a change handler", async () => {
    render(dialog(undefined, (_open, details) => details.cancel()));
    await press();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("the panel beside that code", () => {
  it("opens the dialog only once its switch says saved", async () => {
    render(<PublishPanel />);
    const publish = () =>
      act(async () => void fireEvent.click(screen.getByRole("button", { name: "Publish" })));
    await publish();
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("switch", { name: "saved" }));
    await publish();
    expect(screen.queryByRole("dialog")).not.toBeNull();
  });
});

/** A press as a mouse makes it: Menu, Select and Tabs don't wait for the click. */
const mouse = (element: HTMLElement) =>
  act(async () => {
    const press = { button: 0, detail: 1, pointerType: "mouse" };
    fireEvent.pointerDown(element, press);
    fireEvent.mouseDown(element, press);
    element.focus();
    fireEvent.pointerUp(element, press);
    fireEvent.mouseUp(element, press);
    fireEvent.click(element, press);
    await new Promise((done) => setTimeout(done, 50));
  });

describe("Menu, Select and Tabs, which act before the click", () => {
  type Click = { onClick?: ComponentProps<typeof MenuTrigger>["onClick"] };
  type Change = (value: unknown, details: { cancel(): void }) => void;
  const controls = ({ onClick }: Click, onChange?: Change) => (
    <>
      <Menu onOpenChange={onChange}>
        <MenuTrigger onClick={onClick}>More</MenuTrigger>
        <MenuContent>
          <MenuItem>Rename</MenuItem>
        </MenuContent>
      </Menu>
      <Select onOpenChange={onChange}>
        <SelectTrigger aria-label="Plan" onClick={onClick} />
        <SelectContent>
          <SelectItem value="pro">Pro</SelectItem>
        </SelectContent>
      </Select>
      <Tabs defaultValue="one" onValueChange={onChange}>
        <TabsList>
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two" onClick={onClick}>
            Two
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </>
  );
  const parts = [
    ["Menu", () => screen.getByText("More"), "aria-expanded"],
    ["Select", () => screen.getByLabelText("Plan"), "aria-expanded"],
    ["Tabs", () => screen.getByText("Two"), "aria-selected"],
  ] as const;

  it.each(parts)("%s acts in spite of preventBaseUIHandler in onClick", async (_, find, state) => {
    render(controls({ onClick: (event) => event.preventBaseUIHandler() }));
    const element = find();
    await mouse(element);
    expect(element.getAttribute(state)).toBe("true");
  });

  it.each(parts)("%s doesn't act after details.cancel()", async (_, find, state) => {
    render(controls({}, (_value, details) => details.cancel()));
    const element = find();
    await mouse(element);
    expect(element.getAttribute(state)).toBe("false");
  });
});

interface Settings {
  weekly: boolean;
  volume: number;
  plan: string;
  days: string[];
  name: string;
}

function Form({ settings }: { settings?: Settings }) {
  return (
    <>
      <Switch aria-label="Weekly" checked={settings?.weekly ?? false} />
      <Checkbox aria-label="Terms" checked={settings?.weekly ?? false} />
      <Slider aria-label="Volume" value={settings?.volume ?? 0} />
      <Select items={{ pro: "Pro" }} value={settings?.plan ?? null}>
        <SelectTrigger aria-label="Plan">
          <SelectValue placeholder="Pick a plan" />
        </SelectTrigger>
      </Select>
      <ToggleGroup aria-label="Days" value={settings?.days ?? []}>
        <Toggle value="mon">Monday</Toggle>
      </ToggleGroup>
      <Input aria-label="Name" value={settings?.name ?? ""} readOnly />
    </>
  );
}

describe("a value that is still loading", () => {
  const settings: Settings = { weekly: true, volume: 40, plan: "pro", days: ["mon"], name: "Ada" };

  it("shows once it arrives, after the empty values the page names", () => {
    const { rerender } = render(<Form />);
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");
    rerender(<Form settings={settings} />);
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe("true");
    expect((screen.getByRole("slider", { hidden: true }) as HTMLInputElement).value).toBe("40");
    expect(screen.getByRole("combobox").textContent).toContain("Pro");
    expect(screen.getByText("Monday").getAttribute("aria-pressed")).toBe("true");
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Ada");
  });

  it("is ignored when the control started with undefined", () => {
    const warn = vi.spyOn(console, "error").mockImplementation(() => {});
    const controls = (on?: boolean, plan?: string) => (
      <>
        <Toggle pressed={on}>Bold</Toggle>
        <Switch aria-label="Weekly" checked={on} />
        <Select items={{ pro: "Pro" }} value={plan}>
          <SelectTrigger aria-label="Plan">
            <SelectValue placeholder="Pick a plan" />
          </SelectTrigger>
        </Select>
      </>
    );
    const { rerender } = render(controls());
    rerender(controls(true, "pro"));
    expect(screen.getByText("Bold").getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("combobox").textContent).toContain("Pick a plan");
    warn.mockRestore();
  });
});

describe("the code of the guide", () => {
  it("opens the dialog only once the page is saved", async () => {
    const press = () => act(async () => void fireEvent.click(screen.getByText("Publish")));
    const { rerender } = render(<PublishButton saved={false} />);
    await press();
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<PublishButton saved />);
    await press();
    expect(screen.queryByRole("dialog")).not.toBeNull();
  });

  it("shows settings that load later, and warns of nothing", () => {
    const error = vi.spyOn(console, "error");
    const { rerender } = render(<SettingsForm settings={undefined} onChange={() => {}} />);
    rerender(
      <SettingsForm settings={{ name: "Ada", weekly: true, days: ["mon"] }} onChange={() => {}} />,
    );
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Ada");
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText("Monday").getAttribute("aria-pressed")).toBe("true");
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("is right that Slider and Number Field show a value whenever it comes", () => {
    const form = (value?: number) => (
      <>
        <Slider aria-label="Volume" value={value} />
        <NumberField aria-label="Seats" value={value} />
      </>
    );
    const { rerender } = render(form());
    rerender(form(7));
    const values = ["Volume", "Seats"].map((name) => screen.getByLabelText(name));
    expect(values.map((input) => (input as HTMLInputElement).value)).toEqual(["7", "7"]);
  });

  it("has Jest transform our package and no other, as npm and as pnpm install it", async () => {
    const { snippetWith } = await drawnGuide("common-tasks");
    const [, pattern = ""] = snippetWith("transformIgnorePatterns").match(/"(.+)"/) ?? [];
    const left = (path: string) => new RegExp(pattern).test(path);
    const pnpm = (name: string) =>
      `/app/node_modules/.pnpm/${name}@1.0.0/node_modules/${name}/a.js`;
    expect(left("/app/node_modules/glowyx-ui/dist/index.js")).toBe(false);
    expect(left(pnpm("glowyx-ui"))).toBe(false);
    expect(left("/app/node_modules/react/index.js")).toBe(true);
    expect(left(pnpm("react"))).toBe(true);
  });
});
