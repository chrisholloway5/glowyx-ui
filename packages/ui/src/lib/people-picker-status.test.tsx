import { Combobox } from "@base-ui/react/combobox";
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { PickerStatus, pickerListLabels } from "./people-picker-status.js";

describe("PickerStatus", () => {
  it("says that nothing is found, and offers no second try", async () => {
    render(
      <Combobox.Root>
        <PickerStatus
          status="ready"
          isOutdated={false}
          count={0}
          isBare
          hasMore={false}
          statusText=""
          labels={pickerListLabels}
          input={createRef<HTMLInputElement>()}
          retryButton={createRef<HTMLButtonElement>()}
          onRetry={() => {}}
        />
      </Combobox.Root>,
    );
    expect(await screen.findByText("Nothing found")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
