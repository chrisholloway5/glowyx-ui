"use client";

import { PaymentFieldFrame, PaymentMark, type TokenStyles, useTokenStyles } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

type FieldEvent = {
  type: "ready" | "focus" | "blur" | "change";
  complete: boolean;
  empty: boolean;
};

/**
 * Stands in for your provider's script. It puts a frame into your element and tells you what goes on in
 * it, but never what is typed.
 */
function createField(place: HTMLElement, name: string, tell: (event: FieldEvent) => void) {
  const frame = document.createElement("iframe");
  frame.title = name;
  frame.style.cssText = "display:block;width:100%;height:20px;border:0";
  frame.srcdoc = `<!doctype html><html lang="en"><title>${name}</title><style>body{margin:0}input{display:block;box-sizing:border-box;width:100%;height:20px;padding:0;border:0;outline:0;background:none;color:inherit;font:inherit}input::placeholder{color:var(--placeholder);opacity:1}</style><input aria-label="${name}" placeholder="1234 1234 1234 1234" inputmode="numeric" autocomplete="off">`;
  const input = () => frame.contentDocument?.querySelector("input");
  frame.addEventListener("load", () => {
    const say = (type: FieldEvent["type"]) => () => {
      const digits = input()?.value.replace(/\D/g, "") ?? "";
      tell({ type, complete: digits.length === 16, empty: digits === "" });
    };
    input()?.addEventListener("focus", say("focus"));
    input()?.addEventListener("blur", say("blur"));
    input()?.addEventListener("input", say("change"));
    say("ready")();
  });
  place.append(frame);
  return {
    focus: () => input()?.focus(),
    remove: () => frame.remove(),
    update: ({ color, placeholderColor, fontFamily, fontSize }: TokenStyles) => {
      const body = frame.contentDocument?.body;
      if (!body) return;
      Object.assign(body.style, { color, fontFamily, fontSize });
      body.style.setProperty("--placeholder", placeholderColor);
    },
  };
}

export default function PaymentFieldFrameBasic() {
  const mount = useRef<HTMLDivElement>(null);
  const field = useRef<ReturnType<typeof createField> | null>(null);
  const styles = useTokenStyles();
  const [state, setState] = useState({ ready: false, focused: false, complete: false });
  const [error, setError] = useState("");

  useEffect(() => {
    if (!mount.current) return;
    const created = createField(mount.current, "Card number", ({ type, complete, empty }) => {
      setState((last) => ({
        ready: true,
        focused: type === "focus" || (type === "change" && last.focused),
        complete,
      }));
      // Not at the first digit: only when somebody leaves the field.
      if (type === "blur") setError(complete || empty ? "" : "This card number is too short.");
      else if (complete) setError("");
    });
    field.current = created;
    return () => created.remove();
  }, []);

  useEffect(() => {
    if (state.ready && styles) field.current?.update(styles);
  }, [state.ready, styles]);

  return (
    <PaymentFieldFrame
      label="Card number"
      loading={!state.ready}
      focused={state.focused}
      complete={state.complete}
      error={error}
      onLabelPress={() => field.current?.focus()}
      start={<PaymentMark kind="card" size="sm" />}
      className="w-full max-w-sm"
    >
      <div ref={mount} />
    </PaymentFieldFrame>
  );
}
