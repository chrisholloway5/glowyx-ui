"use client";

import {
  Button,
  Form,
  NumberField,
  SaveBar,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SettingsGroup,
  SettingsList,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowLabel,
  Switch,
  Toggle,
  ToggleGroup,
  useTheme,
} from "glowyx-ui";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { pages } from "@/content/site";
import { act } from "@/lib/act";
import { people } from "@/lib/pretend";
import { getSettings, saveSettings } from "@/lib/server";
import type { Settings } from "@/lib/types";
import { put, useAnswer } from "@/lib/use-answer";
import { useMe } from "@/lib/use-me";
import { usual } from "@/lib/use-settings";
import { Failure } from "./failure";
import { gutter, PageTop } from "./page-top";
import { SampleMenu } from "./sample-menu";

export function SettingsPage() {
  const answer = useAnswer("settings", getSettings);
  return (
    <>
      <PageTop title={pages.settings.title} about="For everybody, and for this device alone" />
      <SettingsList variant="separated" size="sm" className={`${gutter} max-w-3xl py-5`}>
        {answer.status === "error" ? (
          <Failure of={answer} size="sm" />
        ) : (
          <ForEverybody saved={answer.data} />
        )}
        <OnThisDevice />
        <SettingsGroup
          title="The sample"
          description="Until lib/server.ts asks your own server, all of this is made up in the browser."
        >
          <SettingsRow>
            <SettingsRowLabel>The pretend server</SettingsRowLabel>
            <SettingsRowDescription>
              See the panel slow, failing or empty, or as somebody who may do less.
            </SettingsRowDescription>
            <SettingsRowControl>
              <SampleMenu plain />
            </SettingsRowControl>
          </SettingsRow>
        </SettingsGroup>
      </SettingsList>
    </>
  );
}

const rows = ([25, 50, 100] as const).map((value) => ({ value, label: `${value} rows` }));

/** What the server keeps. Nothing counts before Save. */
function ForEverybody({ saved }: { saved: Settings | undefined }) {
  const router = useRouter();
  const mayChange = useMe().may("settings");
  const [draft, setDraft] = useState<Partial<Settings>>({});
  const before = saved ?? usual;
  const now = { ...before, ...draft };
  const names = Object.keys(draft) as (keyof Settings)[];
  const changed = names.filter((name) => draft[name] !== before[name]).length;
  const set = (change: Partial<Settings>) => setDraft((last) => ({ ...last, ...change }));
  const locked = !mayChange || !saved;

  return (
    <Form>
      <SettingsGroup
        title="For everybody"
        description={
          mayChange
            ? "Counts for the whole panel once it is saved."
            : `Only ${people.owner.name} can change these.`
        }
      >
        <SettingsRow name="goOn" disabled={locked}>
          <SettingsRowLabel>Go on by itself</SettingsRowLabel>
          <SettingsRowDescription>
            After a step is done, the next order of the list opens.
          </SettingsRowDescription>
          <SettingsRowControl>
            <Switch checked={now.goOn} onCheckedChange={(goOn) => set({ goOn })} />
          </SettingsRowControl>
        </SettingsRow>
        <SettingsRow name="letters" disabled={locked}>
          <SettingsRowLabel>Letters as shortcuts</SettingsRowLabel>
          <SettingsRowDescription>
            E, J, K and the others work without another key. Switch them off if you speak to the
            computer.
          </SettingsRowDescription>
          <SettingsRowControl>
            <Switch checked={now.letters} onCheckedChange={(letters) => set({ letters })} />
          </SettingsRowControl>
        </SettingsRow>
        <SettingsRow name="rows" disabled={locked}>
          <SettingsRowLabel>Rows of the list of orders</SettingsRowLabel>
          <SettingsRowDescription>
            What it begins with. Each list can be changed.
          </SettingsRowDescription>
          <SettingsRowControl>
            <Select
              items={rows}
              value={now.rows}
              onValueChange={(value) => value && set({ rows: value })}
            >
              <SelectTrigger size="sm" className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {rows.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingsRowControl>
        </SettingsRow>
        <SettingsRow name="low" disabled={locked}>
          <SettingsRowLabel>Stock counts as low from</SettingsRowLabel>
          <SettingsRowDescription>
            For new products to begin with. Those that are there keep theirs.
          </SettingsRowDescription>
          <SettingsRowControl>
            <NumberField
              size="sm"
              required
              min={0}
              max={9999}
              value={now.low}
              onValueChange={(low) => set({ low: low ?? 0 })}
              className="w-32"
            />
          </SettingsRowControl>
        </SettingsRow>
      </SettingsGroup>
      <SaveBar
        dirty={changed}
        router={router}
        onDiscard={() => setDraft({})}
        onSave={async () => {
          if (!(await act(() => saveSettings(now)))) throw new Error("It wasn’t saved. Try again.");
          put("settings", now);
          setDraft({});
        }}
      />
    </Form>
  );
}

const modes = [
  { value: "light", label: "Day" },
  { value: "dark", label: "Night" },
  { value: "system", label: "Like the device" },
] as const;
const densities = [
  { value: "compact", label: "Close" },
  { value: "normal", label: "Wide" },
  { value: "touch", label: "For fingers" },
] as const;

/** What this browser keeps. It counts at once. */
function OnThisDevice() {
  const { mode, setMode, settings, setSettings } = useTheme();
  const density = settings.density ?? "normal";
  return (
    <SettingsGroup title="On this device" description="Counts at once, and nobody else sees it.">
      <SettingsRow>
        <SettingsRowLabel>Day or night</SettingsRowLabel>
        <SettingsRowControl>
          <ToggleGroup
            aria-label="Day or night"
            size="sm"
            variant="outline"
            value={mode ? [mode] : []}
            onValueChange={([value]) => value && setMode(value as (typeof modes)[number]["value"])}
          >
            {modes.map(({ value, label }) => (
              <Toggle key={value} value={value}>
                {label}
              </Toggle>
            ))}
          </ToggleGroup>
        </SettingsRowControl>
      </SettingsRow>
      <SettingsRow>
        <SettingsRowLabel>Room between the lines</SettingsRowLabel>
        <SettingsRowControl>
          <ToggleGroup
            aria-label="Room between the lines"
            size="sm"
            variant="outline"
            value={[density]}
            onValueChange={([value]) => value && setSettings({ density: value as typeof density })}
          >
            {densities.map(({ value, label }) => (
              <Toggle key={value} value={value}>
                {label}
              </Toggle>
            ))}
          </ToggleGroup>
        </SettingsRowControl>
      </SettingsRow>
      <SettingsRow>
        <SettingsRowLabel>As it was</SettingsRowLabel>
        <SettingsRowControl>
          <Reset />
        </SettingsRowControl>
      </SettingsRow>
    </SettingsGroup>
  );
}

function Reset() {
  const { reset } = useTheme();
  return (
    <Button variant="outline" size="sm" onClick={() => reset()}>
      Put the look back
    </Button>
  );
}
