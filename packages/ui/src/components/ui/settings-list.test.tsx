import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { Input } from "./input.js";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control.js";
import {
  SettingsGroup,
  SettingsList,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowDetails,
  SettingsRowIcon,
  SettingsRowLabel,
  type SettingsRowProps,
} from "./settings-list.js";
import { Switch } from "./switch.js";

function Row(props: SettingsRowProps) {
  return (
    <SettingsRow data-testid="row" {...props}>
      <SettingsRowLabel>Comments</SettingsRowLabel>
      <SettingsRowDescription>When somebody answers you.</SettingsRowDescription>
      <SettingsRowControl>
        <Switch />
      </SettingsRowControl>
    </SettingsRow>
  );
}

describe("SettingsRow", () => {
  it("names and describes its control", async () => {
    const { container } = render(
      <SettingsList>
        <SettingsGroup title="Email" description="To ana@example.com">
          <Row />
        </SettingsGroup>
      </SettingsList>,
    );
    const control = screen.getByRole("switch", { name: "Comments" });
    expect(control).toHaveAccessibleDescription("When somebody answers you.");
    expect(screen.getByRole("region", { name: "Email" })).toContainElement(control);
    expect(screen.getByRole("heading", { level: 2, name: "Email" })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("works its control from the label and not from the rest of the row", async () => {
    render(<Row />);
    await userEvent.click(screen.getByText("Comments"));
    expect(screen.getByRole("switch")).toBeChecked();
    await userEvent.click(screen.getByText("When somebody answers you."));
    await userEvent.click(screen.getByTestId("row"));
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("is a Field: its value is sent, and its error shows", async () => {
    const onFormSubmit = vi.fn();
    const { rerender } = render(
      <Form onFormSubmit={onFormSubmit}>
        <Row name="comments" />
        <SettingsRow name="address">
          <SettingsRowLabel>Address</SettingsRowLabel>
          <FieldError>Choose an address.</FieldError>
          <SettingsRowControl>
            <Input required />
          </SettingsRowControl>
        </SettingsRow>
        <Button type="submit">Save</Button>
      </Form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    const address = screen.getByRole("textbox", { name: "Address" });
    expect(address).toHaveAccessibleDescription("Choose an address.");
    expect(address).toHaveFocus();
    await userEvent.type(address, "spring");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onFormSubmit.mock.calls[0]?.[0]).toEqual({ comments: false, address: "spring" });
    rerender(<Row disabled />);
    expect(screen.getByRole("switch")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByTestId("row")).toHaveAttribute("data-disabled");
  });

  it("names a control that is a group, whose name is no label of HTML", async () => {
    const { container } = render(
      <SettingsRow>
        <SettingsRowLabel nativeLabel={false} render={<span />}>
          Calendar
        </SettingsRowLabel>
        <SettingsRowControl>
          <SegmentedControl defaultValue="ask">
            <SegmentedControlItem value="ask">Ask</SegmentedControlItem>
            <SegmentedControlItem value="never">Never</SegmentedControlItem>
          </SegmentedControl>
        </SettingsRowControl>
      </SettingsRow>,
    );
    expect(screen.getByRole("radiogroup", { name: "Calendar" })).toBeInTheDocument();
    expect(container.querySelector("[for]")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("takes a ref, a className and what else a div takes", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <SettingsRow ref={ref} className="px-8" id="comments-row" hidden>
        <SettingsRowLabel>Comments</SettingsRowLabel>
      </SettingsRow>,
    );
    expect(ref.current).toHaveAttribute("id", "comments-row");
    expect(ref.current).toHaveClass("px-8");
    expect(ref.current).not.toHaveClass("px-4");
    expect(ref.current).not.toBeVisible();
  });
});

describe("a row that is a link", () => {
  const members = (props: SettingsRowProps) => (
    <SettingsRow {...props}>
      <SettingsRowIcon>
        <svg />
      </SettingsRowIcon>
      <SettingsRowLabel>Members</SettingsRowLabel>
      <SettingsRowDescription>Who can see this</SettingsRowDescription>
      <SettingsRowControl>12</SettingsRowControl>
    </SettingsRow>
  );

  it("has one link, named by the label and described by the value and the text", async () => {
    const { container } = render(members({ href: "/members" }));
    const link = screen.getByRole("link", { name: "Members" });
    expect(link).toHaveAttribute("href", "/members");
    expect(link).toHaveAccessibleDescription("12 Who can see this");
    await expectNoA11yViolations(container);
  });

  it("is a button without an address, and sends no form", async () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(<form onSubmit={onSubmit}>{members({ onClick })}</form>);
    await userEvent.click(screen.getByRole("button", { name: "Members" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("leads nowhere while it is disabled", async () => {
    const onClick = vi.fn();
    const { rerender } = render(members({ href: "/members", disabled: true, onClick }));
    const link = screen.getByRole("link", { name: "Members" });
    expect(link).not.toHaveAttribute("href");
    expect(link).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(link);
    rerender(members({ disabled: true, onClick }));
    expect(screen.getByRole("button")).toBeDisabled();
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("leads nowhere while it is disabled, with a router's link either", async () => {
    render(
      <SettingsRow href="/members" disabled>
        <SettingsRowLabel render={<a href="/members" data-router="" />}>Members</SettingsRowLabel>
      </SettingsRow>,
    );
    expect(screen.getByRole("link", { name: "Members" })).not.toHaveAttribute("href");
  });

  it("points at no description that isn't there", () => {
    render(
      <SettingsRow href="/plan">
        <SettingsRowLabel>Plan</SettingsRowLabel>
      </SettingsRow>,
    );
    expect(screen.getByRole("link")).not.toHaveAttribute("aria-describedby");
  });
});

function Quiet({ start = false }) {
  const [open, setOpen] = useState(start);
  return (
    <SettingsRow>
      <SettingsRowLabel>Quiet hours</SettingsRowLabel>
      <SettingsRowControl>
        <Switch checked={open} onCheckedChange={setOpen} />
      </SettingsRowControl>
      <SettingsRowDetails open={open}>
        <Field>
          <FieldLabel>From</FieldLabel>
          <Input />
        </Field>
      </SettingsRowDetails>
    </SettingsRow>
  );
}

describe("SettingsRowDetails", () => {
  afterEach(() => vi.useRealTimers());

  it("is out of the order of Tab while it is closed, and next in it once open", async () => {
    render(<Quiet />);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    await userEvent.tab();
    expect(screen.getByRole("switch", { name: "Quiet hours" })).toHaveFocus();
    await userEvent.keyboard(" ");
    await userEvent.tab();
    expect(screen.getByRole("textbox", { name: "From" })).toHaveFocus();
  });

  it("says that more has appeared, once, and not of what was open from the start", () => {
    vi.useFakeTimers();
    const { unmount } = render(<Quiet start />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    unmount();
    render(<Quiet />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    act(() => screen.getByRole("switch").click());
    expect(screen.getByRole("status")).toHaveTextContent("More settings below.");
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});

describe("SettingsGroup", () => {
  it("has the heading level you give, and none without a title", () => {
    render(
      <SettingsList variant="plain" size="lg">
        <SettingsGroup title="Email" headingLevel={3}>
          <Row />
        </SettingsGroup>
        <SettingsGroup aria-label="Other">
          <Row />
        </SettingsGroup>
      </SettingsList>,
    );
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Email");
    expect(screen.getByRole("region", { name: "Other" })).toBeInTheDocument();
  });
});

it("renders on a server", () => {
  const html = renderToString(
    <SettingsList>
      <Row />
      <SettingsRow href="/plan">
        <SettingsRowLabel>Plan</SettingsRowLabel>
      </SettingsRow>
    </SettingsList>,
  );
  expect(html).toContain("Comments");
  expect(html).toContain('href="/plan"');
});
