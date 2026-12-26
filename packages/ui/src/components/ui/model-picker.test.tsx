import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldLabel } from "./field.js";
import {
  ModelPicker,
  ModelPickerContent,
  ModelPickerEffort,
  type ModelPickerEffortProps,
  ModelPickerGroup,
  ModelPickerItem,
  ModelPickerList,
  type ModelPickerModel,
  type ModelPickerProps,
  ModelPickerSearch,
  ModelPickerTrigger,
} from "./model-picker.js";

const models: ModelPickerModel[] = [
  { id: "nova-3", name: "Nova 3", description: "For most questions", contextSize: 200_000 },
  { id: "nova-3-mini", name: "Nova-3 Mini", tags: ["Fast"] },
  {
    id: "atlas",
    name: "Atlas",
    group: "Long documents",
    disabled: true,
    disabledReason: "Needs the Team plan",
  },
];

const levels = [
  { value: "low", label: "Low", description: "A few seconds." },
  { value: "high", label: "High", description: "Up to a minute." },
];

const Picker = (props: Partial<ModelPickerProps>) => <ModelPicker models={models} {...props} />;

function WithEffort({
  effort,
  ...props
}: Partial<ModelPickerProps> & { effort?: Partial<ModelPickerEffortProps> }) {
  return (
    <Picker {...props}>
      <ModelPickerTrigger />
      <ModelPickerContent>
        <ModelPickerSearch />
        <ModelPickerList />
        <ModelPickerEffort levels={levels} {...effort} />
      </ModelPickerContent>
    </Picker>
  );
}

const trigger = () => screen.getByRole("combobox", { name: /^Model: |no longer available|Choose/ });
const search = () => screen.findByRole("combobox", { name: "Search models" });
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
async function openIt() {
  await userEvent.click(trigger());
  const input = await search();
  await waitFor(() => expect(input).toHaveFocus());
  return input;
}

afterEach(() => vi.useRealTimers());

describe("ModelPicker", () => {
  it("says in the trigger's name which model is chosen", async () => {
    const onValueChange = vi.fn();
    render(<Picker defaultValue="nova-3" onValueChange={onValueChange} />);
    expect(trigger()).toHaveAccessibleName("Model: Nova 3");
    await openIt();
    expect(screen.getByRole("dialog", { name: "Model" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Nova 3" })).toHaveAttribute("aria-selected", "true");
    await userEvent.click(screen.getByRole("option", { name: "Nova-3 Mini" }));
    await closed();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("nova-3-mini", models[1]);
    expect(trigger()).toHaveAccessibleName("Model: Nova-3 Mini");
    expect(trigger()).toHaveFocus();
  });

  it("keeps the choice of whoever controls it", async () => {
    const onValueChange = vi.fn();
    render(<Picker value="nova-3" onValueChange={onValueChange} />);
    await openIt();
    await userEvent.click(screen.getByRole("option", { name: "Nova-3 Mini" }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(trigger()).toHaveAccessibleName("Model: Nova 3");
  });

  it("puts what a model is good at into its description", async () => {
    render(<Picker locale="en-US" />);
    expect(trigger()).toHaveAccessibleName("Model: Choose a model");
    await openIt();
    expect(screen.getByRole("option", { name: "Nova 3" })).toHaveAccessibleDescription(
      "200K context For most questions",
    );
    expect(screen.getByRole("option", { name: "Nova-3 Mini" })).toHaveAccessibleDescription("Fast");
  });

  it("reaches a model that can't be used, gives the reason and doesn't choose it", async () => {
    const onValueChange = vi.fn();
    render(<Picker defaultValue="nova-3" onValueChange={onValueChange} />);
    const input = await openIt();
    const atlas = screen.getByRole("option", { name: "Atlas" });
    expect(atlas).toHaveAttribute("aria-disabled", "true");
    expect(atlas).toHaveAccessibleDescription("Needs the Team plan");
    await userEvent.type(input, "atlas{ArrowDown}");
    expect(input).toHaveAttribute("aria-activedescendant", screen.getByRole("option").id);
    await userEvent.keyboard("{Enter}");
    await userEvent.click(screen.getByRole("option", { name: "Atlas" }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("finds a name however it is written, and by group and tag", async () => {
    render(<Picker />);
    const input = await openIt();
    for (const [query, found] of [
      ["nova3", 2],
      ["NOVA 3 mini", 1],
      ["mini nova", 1],
      ["fast", 1],
      ["documents", 1],
      ["nóva", 2],
      ["-", 3],
      ["zebra", 0],
    ] as const) {
      await userEvent.clear(input);
      await userEvent.type(input, query);
      expect(options(), query).toHaveLength(found);
    }
    expect(screen.getByText("No model matches.")).toBeInTheDocument();
  });

  it("warns about a model that is gone, and doesn't put another in its place", async () => {
    const onValueChange = vi.fn();
    render(<Picker name="model" defaultValue="nova-2" onValueChange={onValueChange} />);
    expect(trigger()).toHaveAccessibleName("nova-2 is no longer available");
    expect(trigger()).toHaveTextContent("nova-2");
    expect(document.querySelector<HTMLInputElement>("input[name=model]")).toHaveValue("nova-2");
    await openIt();
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("nova-2 is no longer available")).toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("waits for the models before it calls one gone", async () => {
    const { rerender } = render(<Picker models={[]} loading value="nova-3" />);
    expect(trigger()).toHaveAccessibleName("Model: Loading models");
    await openIt();
    expect(screen.getAllByRole("status").map((one) => one.textContent)).toContain("Loading models");
    expect(document.querySelectorAll("[data-slot=model-picker-loading-row]")).toHaveLength(3);
    expect(screen.queryByText("There are no models.")).toBeNull();
    rerender(<Picker models={models} value="nova-3" />);
    expect(trigger()).toHaveAccessibleName("Model: Nova 3");
    expect(options()).toHaveLength(3);
    rerender(<Picker models={[]} value={null} />);
    expect(screen.getByText("There are no models.")).toBeInTheDocument();
  });

  it("shows the search from eight models up, and searches without it too", async () => {
    const many = Array.from({ length: 8 }, (_, i) => ({ id: `m${i}`, name: `Model ${i}` }));
    const { unmount } = render(<Picker />);
    expect(await openIt()).toHaveAttribute("inputmode", "none");
    await userEvent.keyboard("mini");
    expect(options()).toHaveLength(1);
    unmount();
    render(<Picker models={many} />);
    expect(await openIt()).not.toHaveAttribute("inputmode");
  });

  it("changes the effort and keeps the list open, and the effort when it is closed", async () => {
    const onEffort = vi.fn();
    render(
      <WithEffort
        defaultValue="nova-3"
        effort={{ defaultValue: "low", onValueChange: onEffort }}
      />,
    );
    await openIt();
    const row = () => within(screen.getByRole("radiogroup", { name: "Effort" }));
    expect(row().getByRole("radio", { name: "Low" })).toBeChecked();
    await userEvent.click(row().getByRole("radio", { name: "High" }));
    expect(onEffort).toHaveBeenCalledExactlyOnceWith("high");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await closed();
    await openIt();
    expect(row().getByRole("radio", { name: "High" })).toBeChecked();
  });

  it("shows what the chosen effort means, and says it of each", async () => {
    render(<WithEffort defaultValue="nova-3" effort={{ defaultValue: "low" }} />);
    await openIt();
    expect(screen.getByText("A few seconds.")).toBeVisible();
    expect(screen.getByText("Up to a minute.")).not.toBeVisible();
    expect(screen.getByRole("radio", { name: "High" })).toHaveAccessibleDescription(
      "Up to a minute.",
    );
    await userEvent.click(screen.getByRole("radio", { name: "High" }));
    expect(screen.getByText("A few seconds.")).not.toBeVisible();
    expect(screen.getByText("Up to a minute.")).toBeVisible();
  });

  it("has no effort for a model that has no levels", async () => {
    render(
      <WithEffort
        defaultValue="nova-3"
        effort={{ levels: ({ id }) => (id === "nova-3" ? levels : undefined) }}
      />,
    );
    await openIt();
    expect(screen.getByRole("radiogroup", { name: "Effort" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("option", { name: "Nova-3 Mini" }));
    await closed();
    await openIt();
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  it("is sent with its form, and goes back to the default with it", async () => {
    const form = createRef<HTMLFormElement>();
    render(
      <form ref={form}>
        <Picker name="model" defaultValue="nova-3" />
        <button type="reset">Undo</button>
      </form>,
    );
    const sent = () => new FormData(form.current as HTMLFormElement).get("model");
    await openIt();
    await userEvent.click(screen.getByRole("option", { name: "Nova-3 Mini" }));
    await closed();
    expect(sent()).toBe("nova-3-mini");
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(trigger()).toHaveAccessibleName("Model: Nova 3"));
    expect(sent()).toBe("nova-3");
  });

  it("says both the field's label and the choice", () => {
    render(
      <Field>
        <FieldLabel>Model for new chats</FieldLabel>
        <Picker defaultValue="nova-3" />
      </Field>,
    );
    expect(screen.getByRole("combobox")).toHaveAccessibleName("Model for new chats Nova 3");
  });

  it("keeps the name when only the mark shows", () => {
    render(
      <Picker defaultValue="nova-3">
        <ModelPickerTrigger iconOnly ref={createRef()} className="mt-2" />
        <ModelPickerContent />
      </Picker>,
    );
    expect(trigger()).toHaveAccessibleName("Model: Nova 3");
    expect(document.querySelector("[data-slot=model-picker-value]")).toBeNull();
    expect(trigger()).toHaveClass("mt-2");
  });

  it("draws groups and models by functions of yours", async () => {
    render(
      <Picker>
        <ModelPickerTrigger />
        <ModelPickerContent>
          <ModelPickerSearch />
          <ModelPickerList>
            {(group) => (
              <ModelPickerGroup group={group}>
                {(model) => <ModelPickerItem model={model}>About {model.id}</ModelPickerItem>}
              </ModelPickerGroup>
            )}
          </ModelPickerList>
        </ModelPickerContent>
      </Picker>,
    );
    await openIt();
    expect(screen.getByRole("group", { name: "Long documents" })).toHaveTextContent("About atlas");
  });

  it("speaks another language", async () => {
    render(
      <Picker
        defaultValue="nova-3"
        locale="de"
        labels={{
          title: "Modell",
          trigger: (model) => `Modell: ${model}`,
          search: "Modelle suchen",
          context: (tokens) => `${tokens} Kontext`,
        }}
      />,
    );
    const button = screen.getByRole("combobox", { name: "Modell: Nova 3" });
    await userEvent.click(button);
    expect(await screen.findByRole("dialog", { name: "Modell" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Modelle suchen" })).toBeInTheDocument();
  });

  it("is drawn by a server with its choice, and has no violations", async () => {
    expect(renderToString(<Picker defaultValue="nova-3" />)).toContain("Model: Nova 3");
    const { container } = render(<WithEffort defaultValue="nova-3" />);
    await openIt();
    await act(async () => {});
    await expectNoA11yViolations(container);
    await expectNoA11yViolations(screen.getByRole("dialog"));
  });
});
