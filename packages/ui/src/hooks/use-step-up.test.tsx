import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../components/ui/button.js";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../components/ui/dialog.js";
import type { FormResult } from "./use-form-submit.js";
import {
  type ConfirmIdentityProps,
  type Protect,
  StepUpProvider,
  type StepUpProviderProps,
  useStepUp,
} from "./use-step-up.js";

function Confirm({ open, onOpenChange, action, methods, account, verify }: ConfirmIdentityProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Confirm it's you</DialogTitle>
        <DialogDescription>
          {`${account?.email}, to ${action} (${methods.join(", ")})`}
        </DialogDescription>
        <input
          aria-label="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button
          onClick={async () => {
            const result = await verify("password", password);
            setError(result.ok ? "" : (result.message ?? ""));
          }}
        >
          Confirm
        </Button>
        <p>{error}</p>
      </DialogContent>
    </Dialog>
  );
}

/** A server that wants a password before it does anything. */
function server() {
  let known = false;
  const verify = vi.fn(async (_method: string, value?: string): Promise<FormResult> => {
    if (value !== "right") return { ok: false, message: "Wrong password." };
    known = true;
    return { ok: true };
  });
  const remove = vi.fn(
    async (): Promise<FormResult<string>> =>
      known ? { ok: true, data: "gone" } : { ok: false, stepUp: true },
  );
  return { verify, remove };
}

let protect: Protect;
function Page({ run }: { run: () => Promise<unknown> }) {
  protect = useStepUp();
  return <Button onClick={() => void run()}>Delete</Button>;
}

function show(props: Partial<StepUpProviderProps>, run: () => Promise<unknown>) {
  return render(
    <StrictMode>
      <StepUpProvider
        methods={["password", "code"]}
        account={{ email: "ada@example.com" }}
        verify={async () => ({ ok: true })}
        dialog={Confirm}
        {...props}
      >
        <Page run={run} />
      </StepUpProvider>
    </StrictMode>,
  );
}

const dialog = () => screen.findByRole("dialog", { name: "Confirm it's you" });

describe("useStepUp", () => {
  it("asks, and then runs the action exactly once more", async () => {
    const user = userEvent.setup();
    const { verify, remove } = server();
    const results: unknown[] = [];
    show({ verify }, async () => {
      results.push(await protect(remove, { action: "delete the key Backup script" }));
    });
    const button = screen.getByRole("button", { name: "Delete" });
    await user.click(button);
    expect(await dialog()).toHaveAccessibleDescription(
      "ada@example.com, to delete the key Backup script (password, code)",
    );
    await user.type(screen.getByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(await screen.findByText("Wrong password.")).toBeVisible();
    expect(remove).toHaveBeenCalledTimes(1);

    await user.clear(screen.getByLabelText("Password"));
    await user.type(screen.getByLabelText("Password"), "right");
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    await waitFor(() => expect(results).toEqual([{ ok: true, data: "gone" }]));
    expect(remove).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(button).toHaveFocus());

    // The server knows now, so nobody is asked.
    await user.click(button);
    await waitFor(() => expect(results).toHaveLength(2));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(remove).toHaveBeenCalledTimes(3);
  });

  it("changes nothing when it is called off, and asks anew the next time", async () => {
    const user = userEvent.setup();
    const { verify, remove } = server();
    const results: unknown[] = [];
    show({ verify }, async () => results.push(await protect(remove)));
    const button = screen.getByRole("button", { name: "Delete" });
    await user.click(button);
    await dialog();
    await user.type(screen.getByLabelText("Password"), "half");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(results).toEqual([{ ok: false, canceled: true }]));
    expect(remove).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(button).toHaveFocus());
    await user.click(button);
    await dialog();
    expect(screen.getByLabelText("Password")).toHaveValue("");
  });

  it("doesn't go on when a yes comes after it was called off", async () => {
    const user = userEvent.setup();
    let yes: (result: FormResult) => void = () => {};
    const { remove } = server();
    const results: unknown[] = [];
    show({ verify: () => new Promise((resolve) => (yes = resolve)) }, async () =>
      results.push(await protect(remove)),
    );
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await dialog();
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    await user.keyboard("{Escape}");
    await act(async () => yes({ ok: true }));
    expect(results).toEqual([{ ok: false, canceled: true }]);
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it("asks once for two actions, also for one whose refusal comes late", async () => {
    const user = userEvent.setup();
    const { verify, remove } = server();
    let refuseLate: () => void = () => {};
    const late = vi
      .fn<() => Promise<FormResult>>()
      .mockReturnValueOnce(
        new Promise((resolve) => (refuseLate = () => resolve({ ok: false, stepUp: true }))),
      )
      .mockResolvedValue({ ok: true });
    let results: unknown;
    show({ verify }, async () => {
      results = await Promise.all([protect(remove), protect(remove), protect(late)]);
    });
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await dialog();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    await user.type(screen.getByLabelText("Password"), "right");
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    await waitFor(() => expect(remove).toHaveBeenCalledTimes(4));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await act(async () => refuseLate());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(late).toHaveBeenCalledTimes(2);
    expect(results).toMatchObject([{ ok: true }, { ok: true }, { ok: true }]);
  });

  it("shows a second refusal and doesn't ask again", async () => {
    const user = userEvent.setup();
    const remove = vi.fn(async (): Promise<FormResult> => ({ ok: false, stepUp: true }));
    const results: unknown[] = [];
    show({ refusedMessage: "Not now." }, async () => results.push(await protect(remove)));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await dialog();
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    await waitFor(() => expect(results).toEqual([{ ok: false, message: "Not now." }]));
    expect(remove).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("passes on every other answer, and an error", async () => {
    show({}, async () => {});
    const ended: FormResult = { ok: false, message: "You were signed out." };
    expect(await protect(async () => ended)).toBe(ended);
    expect(await protect(async () => {})).toEqual({ ok: true });
    await expect(protect(() => Promise.reject(new Error("offline")))).rejects.toThrow("offline");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("leaves no action waiting when the provider goes", async () => {
    const user = userEvent.setup();
    const { remove } = server();
    const results: unknown[] = [];
    const { unmount } = show({}, async () => results.push(await protect(remove)));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await dialog();
    unmount();
    await waitFor(() => expect(results).toEqual([{ ok: false, canceled: true }]));
  });

  it("says what is missing without a provider", () => {
    expect(() => renderToString(<Page run={async () => {}} />)).toThrow("<StepUpProvider>");
  });
});
