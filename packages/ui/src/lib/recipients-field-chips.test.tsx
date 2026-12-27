import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RecipientsChips } from "./recipients-field-chips.js";
import { recipientsFieldLabels } from "./recipients-field-text.js";

describe("RecipientsChips", () => {
  it("says in words what is wrong with a chip, and draws no more than asked", () => {
    render(
      <RecipientsChips
        line="to"
        list={[{ address: "Ana" }, { address: "b@x.de" }]}
        shown={1}
        labels={recipientsFieldLabels}
        isOutside={() => false}
        flashing={[]}
        size="md"
        canChange={false}
        onKeys={() => {}}
        onMenu={() => {}}
        onEdit={() => {}}
        onRemove={() => {}}
        hintId="hint"
      />,
    );
    expect(screen.getByRole("button", { name: "Ana, not an address" })).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });
});
