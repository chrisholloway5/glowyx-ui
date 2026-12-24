// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as glowyx from "glowyx-ui";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  Aurora,
  Badge,
  Button,
  buttonVariants,
  Checkbox,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Combobox,
  ComboboxContent,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerContent,
  DrawerTitle,
  GradientText,
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuTrigger,
  PaginationLink,
  Popover,
  PopoverContent,
  PopoverTrigger,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Table,
  TableBody,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import { Component, type ReactElement, type ReactNode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shadcnNames } from "./shadcn-names";

/** What "Coming from shadcn/ui" and "Style a part" say of props, values and slots. tsc checks the values. */

let errors: string[];

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    errors.push(error.message);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const show = (element: ReactElement) =>
  act(async () => void render(<Boundary>{element}</Boundary>));

beforeEach(() => {
  errors = [];
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** The states that people bring along, on our controls. */
function Plans() {
  const [plan, setPlan] = useState("pro");
  const [either, setEither] = useState<string | null>("pro");
  const [views, setViews] = useState(["grid"]);
  return (
    <>
      {/* @ts-expect-error The state has no room for null. */}
      <Select value={plan} onValueChange={setPlan} />
      <Select value={either} onValueChange={setEither} />
      {/* @ts-expect-error A ToggleGroup's value is a list. */}
      <ToggleGroup onValueChange={setPlan} />
      <ToggleGroup multiple value={views} onValueChange={setViews} />
      <RadioGroup value={plan} onValueChange={setPlan} />
      <Tabs value={plan} onValueChange={setPlan} />
    </>
  );
}

describe("the names table", () => {
  it.each([
    [
      "MenuGroupLabel",
      MenuGroup,
      (label: ReactNode) => (
        <Menu defaultOpen>
          <MenuContent>{label}</MenuContent>
        </Menu>
      ),
      MenuGroupLabel,
    ],
    [
      "ComboboxGroupLabel",
      ComboboxGroup,
      (label: ReactNode) => (
        <Combobox defaultOpen items={["Pro"]}>
          <ComboboxInput aria-label="Plan" />
          <ComboboxContent>{label}</ComboboxContent>
        </Combobox>
      ),
      ComboboxGroupLabel,
    ],
    [
      "SelectGroupLabel",
      SelectGroup,
      (label: ReactNode) => (
        <Select defaultOpen>
          <SelectTrigger aria-label="Plan" />
          <SelectContent>{label}</SelectContent>
        </Select>
      ),
      SelectGroupLabel,
    ],
  ] as const)(
    "%s throws outside its group, and works inside it",
    async (_, Group, popup, GroupLabel) => {
      await show(popup(<GroupLabel>Plans</GroupLabel>));
      expect(errors.join()).toMatch(/GroupContext is missing|#\d+/);
      cleanup();
      errors = [];
      await show(
        popup(
          <Group>
            <GroupLabel>Plans</GroupLabel>
          </Group>,
        ),
      );
      expect(errors).toEqual([]);
      expect(screen.getByText("Plans")).toBeTruthy();
    },
  );

  it("takes render where Radix takes asChild", async () => {
    await show(
      <Dialog>
        <DialogTrigger render={<Button />}>Open</DialogTrigger>
      </Dialog>,
    );
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button").className).toContain("glowyx");
  });

  it("keeps a link that looks like a Button a link, with buttonVariants", async () => {
    await show(
      <>
        <a href="/login" className={buttonVariants()}>
          Log in
        </a>
        <Button nativeButton={false} render={<a href="/join">Join</a>} />
      </>,
    );
    expect(screen.getByRole("link").textContent).toBe("Log in");
    expect(screen.getByRole("link").className).toContain("glowyx");
    // Why the row doesn't say render here: a screen reader hears a button.
    expect(screen.getByText("Join").getAttribute("role")).toBe("button");
  });

  it("calls onClick on a menu item, and never onSelect", async () => {
    const onClick = vi.fn();
    const onSelect = vi.fn();
    await show(
      <Menu defaultOpen>
        <MenuTrigger>Open</MenuTrigger>
        <MenuContent>
          <MenuItem onClick={onClick} onSelect={onSelect}>
            Profile
          </MenuItem>
        </MenuContent>
      </Menu>,
    );
    await act(async () => void fireEvent.click(screen.getByText("Profile")));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("shows a closed Select's label only with items", async () => {
    const plan = (items?: Record<string, string>) => (
      <Select items={items} defaultValue="pro">
        <SelectTrigger aria-label="Plan">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="pro">Pro plan</SelectItem>
        </SelectContent>
      </Select>
    );
    await show(plan());
    expect(screen.getByRole("combobox").textContent).toBe("pro");
    cleanup();
    await show(plan({ pro: "Pro plan" }));
    expect(screen.getByRole("combobox").textContent).toBe("Pro plan");
  });

  it("names the attributes that parts carry in place of data-state", async () => {
    await show(
      <>
        <Tabs defaultValue="people">
          <TabsList>
            <TabsTrigger value="people">People</TabsTrigger>
          </TabsList>
          <TabsContent value="people">Three people</TabsContent>
        </Tabs>
        <Checkbox defaultChecked aria-label="News" />
        <Switch defaultChecked aria-label="Sound" />
        <RadioGroup defaultValue="pro">
          <RadioGroupItem value="pro" aria-label="Pro" />
        </RadioGroup>
        <Toggle defaultPressed>Bold</Toggle>
        <Accordion defaultValue={["fees"]}>
          <AccordionItem value="fees">
            <AccordionTrigger>Fees</AccordionTrigger>
            <AccordionContent>None</AccordionContent>
          </AccordionItem>
        </Accordion>
        <Collapsible defaultOpen>
          <CollapsibleTrigger>More</CollapsibleTrigger>
          <CollapsibleContent>Details</CollapsibleContent>
        </Collapsible>
        <Popover defaultOpen>
          <PopoverTrigger>Info</PopoverTrigger>
          <PopoverContent>Hello</PopoverContent>
        </Popover>
      </>,
    );
    const slotsWith = (attribute: string) =>
      [...document.querySelectorAll(`[data-slot][${attribute}]`)].map((part) =>
        part.getAttribute("data-slot"),
      );
    expect(slotsWith("data-active")).toContain("tabs-trigger");
    expect(slotsWith("data-checked")).toEqual(
      expect.arrayContaining(["checkbox", "switch", "radio-group-item"]),
    );
    expect(slotsWith("data-pressed")).toContain("toggle");
    expect(slotsWith("data-open")).toEqual(
      expect.arrayContaining(["accordion-content", "collapsible-content", "popover-content"]),
    );
    expect(slotsWith("data-popup-open")).toEqual(["popover-trigger"]);
    expect(slotsWith("data-panel-open")).toEqual(
      expect.arrayContaining(["accordion-trigger", "collapsible-trigger"]),
    );
    expect(document.querySelectorAll("[data-state]")).toHaveLength(0);
  });

  it("colours a TableRow from data-state too", async () => {
    await show(
      <Table>
        <TableBody>
          <TableRow data-state="selected" />
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole("row").className).toContain("data-[state=selected]:bg-");
  });

  // tsc checks what Plans holds. An expected error that isn't there fails it too.
  it("needs room for null in a Select's state, and for a list in a ToggleGroup's", async () => {
    await show(<Plans />);
    expect(errors).toEqual([]);
  });

  it("names props and values that do something", async () => {
    await show(
      <>
        <PaginationLink href="/" current>
          1
        </PaginationLink>
        <Badge variant="error">Failed</Badge>
        <Badge>Draft</Badge>
        <Alert variant="error">Not saved</Alert>
        <Button variant="destructive" size="md">
          Delete
        </Button>
        <Button size="default">Save</Button>
        <Toggle size="default">Bold</Toggle>
        <Toggle size="md">Italic</Toggle>
        <Select>
          <SelectTrigger size="default" aria-label="Plan" />
        </Select>
        <Select>
          <SelectTrigger size="md" aria-label="Seats" />
        </Select>
        <Button size="icon-xs" aria-label="xs" />
        <Button size="icon-sm" aria-label="sm" />
        <Button size="icon-lg" aria-label="lg" />
        <Drawer defaultOpen side="left">
          <DrawerContent>
            <DrawerTitle>Filters</DrawerTitle>
          </DrawerContent>
        </Drawer>
      </>,
    );
    expect(errors).toEqual([]);
    expect(screen.getByText("1").getAttribute("aria-current")).toBe("page");
    expect(screen.getByText("Bold").className).toBe(screen.getByText("Italic").className);
    expect(screen.getByLabelText("Plan").className).toBe(screen.getByLabelText("Seats").className);
    expect(screen.getByText("Failed").className).not.toBe(screen.getByText("Draft").className);
  });
});

describe("the hooks for your own CSS", () => {
  it("are on a Dialog's title and backdrop, and on the effects", async () => {
    await show(
      <>
        <Aurora />
        <GradientText>Hello</GradientText>
        <Button>Save</Button>
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Delete?</DialogTitle>
          </DialogContent>
        </Dialog>
      </>,
    );
    const count = (selector: string) => document.querySelectorAll(selector).length;
    expect(count('[data-slot="dialog-title"]')).toBe(1);
    expect(count('[data-slot="dialog-backdrop"]')).toBe(1);
    expect(count("[data-glowyx-aurora]")).toBe(1);
    expect(count("[data-glowyx-gradient-text]")).toBe(1);
  });
});

describe("the table", () => {
  it("gives names that exist here, for names that don't", () => {
    const parts = (codes: string[]) => codes.filter((code) => /^[A-Z][A-Za-z]+$/.test(code));
    const ours = parts(shadcnNames.flatMap((row) => row.glowyx));
    expect(ours.filter((name) => !(name in glowyx))).toEqual([]);
    const theirs = parts(shadcnNames.flatMap((row) => row.shadcn));
    expect(theirs.length).toBeGreaterThan(0);
    expect(theirs.filter((name) => name in glowyx)).toEqual([]);
  });

  it("is right that a layout on AccordionContent doesn't reach what is in it", async () => {
    await show(
      <Accordion defaultValue={["a"]}>
        <AccordionItem value="a">
          <AccordionTrigger>Question</AccordionTrigger>
          <AccordionContent className="flex gap-4">
            <b>Answer</b>
          </AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    const around = screen.getByText("Answer").parentElement;
    expect(around?.className.split(" ")).not.toContain("flex");
  });
});
