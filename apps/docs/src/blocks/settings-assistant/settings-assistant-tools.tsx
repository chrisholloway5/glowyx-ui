"use client";

import {
  SegmentedControl,
  SegmentedControlItem,
  SettingsList,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelHeader,
  SettingsPanelTitle,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowIcon,
  SettingsRowLabel,
} from "glowyx-ui";
import type { ReactNode } from "react";
import type { AssistantTool, labels as ourLabels, Permission } from "./settings-assistant-data";

/**
 * What a tool may do now. One that deletes, sends or pays never goes ahead by itself, whatever was
 * saved before that was known of it, and one that nobody has decided on asks.
 */
export const permissionOf = (
  { id, isRisky }: AssistantTool,
  chosen: Readonly<Record<string, Permission>>,
): Permission => {
  const permission = chosen[id] ?? "ask";
  return isRisky && permission === "always" ? "ask" : permission;
};

interface ToolsPanelProps {
  tools: readonly AssistantTool[];
  chosen: Readonly<Record<string, Permission>>;
  onChoose: (id: string, permission: Permission) => void;
  /** What came of the last choice. */
  news: ReactNode;
  labels: typeof ourLabels;
  Heading: "h2";
  hidden: boolean;
}

/** Each thing it may touch, with a choice that is named by it. */
export function ToolsPanel({
  tools,
  chosen,
  onChoose,
  news,
  labels,
  Heading,
  hidden,
}: ToolsPanelProps) {
  return (
    <SettingsPanel id="tools" hidden={hidden}>
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />}>{labels.tools}</SettingsPanelTitle>
        <SettingsPanelDescription>{labels.toolsText}</SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelBody>
        <SettingsList variant="separated">
          {tools.map((tool) => {
            const offered = tool.isRisky
              ? (["ask", "never"] as const)
              : (["always", "ask", "never"] as const);
            return (
              <SettingsRow key={tool.id} name={`tool-${tool.id}`}>
                <SettingsRowIcon className="@max-[15rem]/settings-row:hidden">
                  <tool.icon />
                </SettingsRowIcon>
                <SettingsRowLabel nativeLabel={false} render={<span />}>
                  {tool.name}
                </SettingsRowLabel>
                <SettingsRowDescription>
                  {tool.text}
                  {tool.isRisky && ` ${labels.risky}`}
                </SettingsRowDescription>
                <SettingsRowControl>
                  <SegmentedControl
                    size="sm"
                    // All of them have to be in view: one that is off the edge can't be chosen by anybody who doesn't know of it.
                    className="@max-[24rem]/settings-row:flex @max-[24rem]/settings-row:flex-wrap @max-[24rem]/settings-row:rounded-xl"
                    value={permissionOf(tool, chosen)}
                    onValueChange={(permission) => onChoose(tool.id, permission)}
                  >
                    {offered.map((permission) => (
                      <SegmentedControlItem key={permission} value={permission}>
                        {labels.permissions[permission]}
                      </SegmentedControlItem>
                    ))}
                  </SegmentedControl>
                </SettingsRowControl>
              </SettingsRow>
            );
          })}
        </SettingsList>
        {news}
      </SettingsPanelBody>
    </SettingsPanel>
  );
}
