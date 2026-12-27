import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AuditEntry } from "./audit-entry.js";

vi.mock("./json-viewer.js", () => {
  throw new Error("offline");
});

it("says that the raw record couldn't be loaded, and leaves the entry on the page", async () => {
  const entry = { id: "1", at: 0, action: "Changed", actor: { name: "Ana" }, raw: { a: 1 } };
  render(<AuditEntry entry={entry} />);
  fireEvent.click(screen.getByRole("button", { name: "Raw record" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t load the record");
  expect(screen.getByRole("heading", { name: "Changed" })).toBeInTheDocument();
});
