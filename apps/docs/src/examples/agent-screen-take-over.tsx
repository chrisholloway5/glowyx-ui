"use client";

import { AgentScreen, type AgentScreenInput } from "glowyx-ui";
import { useState } from "react";

/** Stands for the browser on your server. */
const signIn = (typed: number, isSignedIn: boolean) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" width="1280" height="800" font-family="system-ui,sans-serif"><path fill="#eaf0f6" d="M0 0h1280v800H0z"/>${
      isSignedIn
        ? '<path fill="#1f4e79" d="M0 0h1280v96H0z"/><text x="60" y="60" font-size="30" font-weight="600" fill="#fff">Northern Water</text><text x="60" y="180" font-size="36" font-weight="600" fill="#16202c">Your bills</text><rect x="60" y="220" width="1160" height="84" rx="12" fill="#fff"/><text x="90" y="272" font-size="26" fill="#16202c">April</text><text x="1190" y="272" font-size="26" fill="#16202c" text-anchor="end">€ 41.20</text><rect x="60" y="320" width="1160" height="84" rx="12" fill="#fff"/><text x="90" y="372" font-size="26" fill="#16202c">March</text><text x="1190" y="372" font-size="26" fill="#16202c" text-anchor="end">€ 38.75</text>'
        : `<rect x="380" y="140" width="520" height="520" rx="18" fill="#fff"/><text x="420" y="220" font-size="36" font-weight="600" fill="#16202c">Sign in</text><text x="420" y="290" font-size="20" fill="#51606f">Customer number</text><rect x="420" y="306" width="440" height="60" rx="10" fill="#fff" stroke="#c3ccd6" stroke-width="2"/><text x="440" y="344" font-size="24" fill="#16202c">40 118 226</text><text x="420" y="410" font-size="20" fill="#51606f">Password</text><rect x="420" y="426" width="440" height="60" rx="10" fill="#fff" stroke="#1f4e79" stroke-width="3"/><text x="440" y="466" font-size="30" fill="#16202c">${"•".repeat(Math.min(typed, 24))}</text><rect x="420" y="540" width="440" height="64" rx="32" fill="#1f4e79"/><text x="640" y="581" font-size="24" fill="#fff" text-anchor="middle">Sign in</text>`
    }</svg>`,
  )}`;

export default function AgentScreenTakeOver() {
  const [control, setControl] = useState<"agent" | "person">("agent");
  const [typed, setTyped] = useState(0);
  const [isSignedIn, setSignedIn] = useState(false);

  // You would send each of these to your server. It mustn't be logged there: this is a password.
  const onInput = (input: AgentScreenInput) => {
    const isButton =
      input.type === "pointerup" &&
      input.x > 420 &&
      input.x < 860 &&
      input.y > 540 &&
      input.y < 604;
    if (typed > 0 && (isButton || (input.type === "keydown" && input.key === "Enter")))
      setSignedIn(true);
    else if (input.type === "text") setTyped(typed + input.text.length);
    else if (input.type !== "keydown") return;
    else if (input.key === "Backspace") setTyped(Math.max(0, typed - 1));
    else if (input.key.length === 1) setTyped(typed + 1);
  };

  return (
    <AgentScreen
      className="max-w-2xl"
      status={isSignedIn ? "running" : "waiting"}
      request="Please sign in. I don’t have your password."
      control={control}
      onControlChange={async (next) => {
        // Your server stops the agent first.
        await new Promise((resolve) => setTimeout(resolve, 600));
        setControl(next);
      }}
      onInput={onInput}
      src={signIn(typed, isSignedIn)}
      alt={isSignedIn ? "Two water bills, for April and March" : "A form that asks for a password"}
      pointer={isSignedIn ? { x: 1120, y: 262 } : { x: 640, y: 456 }}
      address={isSignedIn ? "northern-water.example/bills" : "northern-water.example/sign-in"}
      actions={[
        { id: "open", label: "Opened the sign-in page" },
        { id: "number", label: "Typed the customer number" },
        { id: "ask", label: "Asked you to sign in" },
      ]}
    />
  );
}
