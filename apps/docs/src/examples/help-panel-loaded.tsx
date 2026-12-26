"use client";

import { HelpLink, HelpPanel, HelpPanelProvider, type HelpTopic } from "glowyx-ui";

/** Stands for your server. The second topic fails the first time. */
let isDown = true;
async function loadTopic(id: string): Promise<HelpTopic | null> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  if (id === "retention" && isDown) {
    isDown = false;
    throw new Error("503");
  }
  const topics: Record<string, HelpTopic> = {
    backups: {
      title: "Backups",
      content: <p>A copy is made each night at two, and kept in another building.</p>,
    },
    retention: {
      title: "How long copies are kept",
      content: <p>Those of the last 30 days, and one of each month for a year.</p>,
    },
  };
  return topics[id] ?? null;
}

export default function HelpPanelLoaded() {
  return (
    <HelpPanelProvider load={loadTopic} helpHref="#all-help">
      <div className="@container w-full max-w-3xl self-stretch">
        <div className="flex min-h-72 flex-col overflow-hidden rounded-lg border border-border @2xl:flex-row">
          <dl className="flex min-w-0 flex-1 flex-col gap-4 p-6 text-sm">
            <div>
              <dt className="font-medium">Last backup</dt>
              <dd className="text-muted-foreground">
                Today at 02:14.{" "}
                <HelpLink topic="backups" label="backups">
                  How it works
                </HelpLink>
              </dd>
            </div>
            <div>
              <dt className="font-medium">Copies kept</dt>
              <dd className="text-muted-foreground">
                41.{" "}
                <HelpLink topic="retention" label="how long copies are kept">
                  Why so many?
                </HelpLink>
              </dd>
            </div>
          </dl>
          <HelpPanel
            mode="beside"
            size="sm"
            className="@max-2xl:w-full @max-2xl:border-s-0 @max-2xl:border-t"
          />
        </div>
      </div>
    </HelpPanelProvider>
  );
}
