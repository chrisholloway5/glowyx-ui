import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RecipientsLineField } from "./recipients-field-line.js";
import { recipientsFieldLabels } from "./recipients-field-text.js";

describe("RecipientsLineField", () => {
  it("hands on what was typed when Enter is pressed", async () => {
    const onAdd = vi.fn(() => "");
    render(
      <RecipientsLineField
        line="to"
        list={[]}
        labels={recipientsFieldLabels}
        isOutside={() => false}
        flashing={[]}
        size="md"
        disabled={false}
        readOnly={false}
        targets={["to", "cc", "bcc"]}
        onAdd={onAdd}
        onRemove={() => {}}
        onEdit={() => {}}
        onMove={() => {}}
        onExpand={() => {}}
      />,
    );
    await userEvent.type(screen.getByRole("combobox", { name: "To" }), "a@x.de{Enter}");
    expect(onAdd).toHaveBeenCalledWith("to", "a@x.de", false);
  });
});
