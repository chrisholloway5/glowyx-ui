"use client";

import {
  Button,
  InlineMessage,
  type PermissionStatusName,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelHeader,
  SettingsPanelTitle,
  usePermission,
  useSteadyPending,
} from "glowyx-ui";
import { useCallback, useEffect, useRef, useState } from "react";
import type { labels as ourLabels } from "./settings-notifications-data";
import type { PermissionPrompt } from "./settings-notifications-prompt";

interface BrowserPanelProps {
  /** Shows one state, whatever the browser says. */
  state: PermissionStatusName | undefined;
  onAllowed: (() => void) | undefined;
  labels: typeof ourLabels;
  Heading: "h2";
}

/** What it says before the browser asks. Most people never press the button for it, so it comes with that. */
const fetchPrompt = () => import("./settings-notifications-prompt");

/** Says why first, and lets the browser ask then: it takes a no for good, and no page can ask again. */
export function BrowserPanel({ state: given, onAllowed, labels, Heading }: BrowserPanelProps) {
  const permission = usePermission("notifications");
  const state = given ?? permission.state;
  const isBlocked = state === "denied" || state === "unsupported";
  const [isOpen, setIsOpen] = useState(false);
  const ask = useRef<HTMLButtonElement>(null);
  const [Prompt, setPrompt] = useState<typeof PermissionPrompt | null>(null);
  const [step, setStep] = useState<"rest" | "loading" | "lost">("rest");
  const isSlow = useSteadyPending(step === "loading");
  const isStill = useRef(true);
  // It comes a moment after the press. Whoever has gone on to something else by then stays there.
  const focusFirstButton = useCallback((prompt: HTMLElement | null) => {
    if (isStill.current) prompt?.querySelector("button")?.focus();
  }, []);

  async function open() {
    if (step === "loading") return;
    // Safari doesn't focus what is pressed.
    ask.current?.focus();
    setStep("loading");
    try {
      const loaded = await fetchPrompt();
      isStill.current = document.activeElement === ask.current;
      setPrompt(() => loaded.PermissionPrompt);
      setIsOpen(true);
      setStep("rest");
    } catch {
      // As without a network. The next press tries again.
      setStep("lost");
    }
  }

  const [closed, setClosed] = useState(0);
  // What was pressed has gone. This button is back in its place, or after a yes only the title is left.
  const isOn = state === "granted";
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (closed > 0 || isOn) {
      const { activeElement, body } = document;
      if (activeElement && activeElement !== body) return;
      (ask.current ?? (closed > 0 ? title.current : null))?.focus();
    }
  }, [closed, isOn]);

  return (
    <SettingsPanel id="browser">
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />} ref={title} tabIndex={-1}>
          {labels.browser}
        </SettingsPanelTitle>
        <SettingsPanelDescription>
          {state === "granted"
            ? labels.browserOn
            : isBlocked
              ? labels.browserBlocked
              : labels.browserText}
        </SettingsPanelDescription>
      </SettingsPanelHeader>
      {state !== "granted" && (
        <SettingsPanelBody>
          {isOpen && Prompt ? (
            <Prompt
              ref={focusFirstButton}
              variant="inline"
              permission="notifications"
              title={isBlocked ? labels.browserHelp : labels.browserWhy}
              description={labels.browserWhyText}
              state={given}
              open
              onOpenChange={(open) => {
                setIsOpen(open);
                setClosed((count) => count + 1);
              }}
              onGranted={() => {
                // Safari tells nobody of the answer. It asks no second time, and this panel knows it then.
                permission.request();
                setClosed((count) => count + 1);
                onAllowed?.();
              }}
              labels={{
                allow: labels.browserAllow,
                later: labels.browserLater,
                close: labels.browserClose,
              }}
            />
          ) : (
            <Button
              ref={ask}
              variant="outline"
              size="sm"
              loading={isSlow}
              // Whoever is about to press finds it there.
              onPointerEnter={() => fetchPrompt().catch(() => {})}
              onClick={open}
              className="wrap-anywhere h-auto min-h-8 max-w-full self-start whitespace-normal"
            >
              {isBlocked ? labels.browserHelp : labels.browserAsk}
            </Button>
          )}
          <InlineMessage size="md" tone="error" toneLabel={labels.error} live="polite">
            {step === "lost" && labels.browserLost}
          </InlineMessage>
        </SettingsPanelBody>
      )}
    </SettingsPanel>
  );
}
