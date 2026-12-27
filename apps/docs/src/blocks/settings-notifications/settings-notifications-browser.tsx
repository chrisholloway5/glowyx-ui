"use client";

import {
  Button,
  PermissionPrompt,
  type PermissionStatusName,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelHeader,
  SettingsPanelTitle,
  usePermission,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import type { labels as ourLabels } from "./settings-notifications-data";

interface BrowserPanelProps {
  /** Shows one state, whatever the browser says. */
  state: PermissionStatusName | undefined;
  onAllowed: (() => void) | undefined;
  labels: typeof ourLabels;
  Heading: "h2";
}

/** It comes a moment after the press, once the browser has been looked at. */
const focusFirstButton = (prompt: HTMLElement | null) => prompt?.querySelector("button")?.focus();

/** Says why first, and lets the browser ask then: it takes a no for good, and no page can ask again. */
export function BrowserPanel({ state: given, onAllowed, labels, Heading }: BrowserPanelProps) {
  const permission = usePermission("notifications");
  const state = given ?? permission.state;
  const isBlocked = state === "denied" || state === "unsupported";
  const [isOpen, setIsOpen] = useState(false);
  const ask = useRef<HTMLButtonElement>(null);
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
          {isOpen ? (
            <PermissionPrompt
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
              onClick={() => setIsOpen(true)}
              className="wrap-anywhere h-auto min-h-8 max-w-full self-start whitespace-normal"
            >
              {isBlocked ? labels.browserHelp : labels.browserAsk}
            </Button>
          )}
        </SettingsPanelBody>
      )}
    </SettingsPanel>
  );
}
