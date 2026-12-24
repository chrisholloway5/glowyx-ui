"use client";

import {
  Button,
  Command,
  CommandEmpty,
  CommandFooter,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
  CommandStatus,
  Label,
  Switch,
} from "glowyx-ui";
import { useEffect, useState } from "react";

interface Plant {
  id: number;
  label: string;
  family: string;
}

const plants: Plant[] = [
  { id: 1, label: "Lavender", family: "Mint family" },
  { id: 2, label: "Rosemary", family: "Mint family" },
  { id: 3, label: "Marigold", family: "Daisy family" },
  { id: 4, label: "Cornflower", family: "Daisy family" },
  { id: 5, label: "Lady's mantle", family: "Rose family" },
  { id: 6, label: "Meadowsweet", family: "Rose family" },
  { id: 7, label: "Foxglove", family: "Plantain family" },
];

/** Stands for your own request, such as fetch(`/api/plants?q=${query}`, { signal }). */
async function searchPlants(query: string, signal: AbortSignal, online: boolean) {
  await new Promise((resolve) => setTimeout(resolve, 600));
  signal.throwIfAborted();
  if (!online) throw new Error("No connection");
  const typed = query.trim().toLowerCase();
  return plants.filter((plant) => plant.label.toLowerCase().includes(typed));
}

export default function CommandServer() {
  const [query, setQuery] = useState("");
  const [online, setOnline] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [found, setFound] = useState(plants);
  const [state, setState] = useState<"done" | "loading" | "failed">("done");

  // biome-ignore lint/correctness/useExhaustiveDependencies: another attempt asks again
  useEffect(() => {
    const request = new AbortController();
    setState("loading");
    searchPlants(query, request.signal, online).then(
      (result) => {
        setFound(result);
        setState("done");
      },
      () => {
        if (!request.signal.aborted) setState("failed");
      },
    );
    return () => request.abort();
  }, [query, online, attempt]);

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Command
        variant="outline"
        label="Plants"
        items={found}
        filter={null}
        query={query}
        onQueryChange={setQuery}
        loading={state === "loading"}
        error={
          state === "failed" ? (
            <span className="flex flex-wrap items-center justify-between gap-2">
              The search didn't answer.
              <Button size="sm" variant="outline" onClick={() => setAttempt(attempt + 1)}>
                Try again
              </Button>
            </span>
          ) : null
        }
      >
        <CommandInput placeholder="Search plants" />
        <CommandList<Plant>>
          {(plant) => (
            <CommandItem>
              <CommandItemText />
              <span className="ms-auto text-muted-foreground text-xs">{plant.family}</span>
            </CommandItem>
          )}
        </CommandList>
        <CommandEmpty>{(typed) => `No plant is called “${typed}”.`}</CommandEmpty>
        <CommandFooter>
          <CommandStatus />
        </CommandFooter>
      </Command>
      <Label className="flex items-center gap-2">
        <Switch checked={online} onCheckedChange={setOnline} />
        Connected
      </Label>
    </div>
  );
}
