import { Autocomplete } from "@base-ui/react/autocomplete";
import { render, renderHook, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RecipientsSuggestions, useRecipientsSuggestions } from "./recipients-field-suggestions.js";

describe("RecipientsSuggestions", () => {
  it("reads name and address, and an address alone once", () => {
    render(
      <Autocomplete.Root
        open
        items={[{ name: "Ana Silva", address: "ana@x.de" }, { address: "ben@x.de" }]}
      >
        <Autocomplete.Input aria-label="To" />
        <RecipientsSuggestions />
      </Autocomplete.Root>,
    );
    expect(screen.getAllByRole("option").map((one) => one.textContent)).toEqual([
      "Ana Silva, ana@x.de",
      "ben@x.de",
    ]);
  });
});

describe("useRecipientsSuggestions", () => {
  it("asks from the first letter on, and tells what went wrong", async () => {
    const onError = vi.fn();
    const load = vi.fn(async () => {
      throw new Error("offline");
    });
    const { result } = renderHook(() => useRecipientsSuggestions(load, onError));
    result.current.onOpenChange(true);
    expect(load).not.toHaveBeenCalled();
    result.current.setQuery("a");
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
  });
});
