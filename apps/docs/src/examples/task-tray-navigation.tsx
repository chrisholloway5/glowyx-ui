"use client";

import {
  Button,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TaskTray,
  TaskTrayProvider,
  useTaskTray,
} from "glowyx-ui";
import { FilmIcon } from "lucide-react";

/** A page of its own. It is gone while another one is open, and its work goes on. */
function Films() {
  const { tasks, run } = useTaskTray();
  const isBusy = tasks.some(({ status }) => status === "running");
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-muted-foreground text-sm">
        {isBusy
          ? "It is being prepared. Go on with something else."
          : "One film, not yet prepared."}
      </p>
      <Button
        variant="outline"
        disabled={isBusy}
        onClick={() =>
          run(
            { title: "Summer by the lake.mp4", detail: "4K, 12 minutes", icon: <FilmIcon /> },
            async ({ signal, onProgress }) => {
              for (let percent = 0; percent < 100; percent += 4) {
                onProgress(percent);
                await new Promise((resolve) => setTimeout(resolve, 400));
                signal.throwIfAborted();
              }
            },
          )
        }
      >
        Prepare the film
      </Button>
    </div>
  );
}

export default function TaskTrayNavigation() {
  return (
    <TaskTrayProvider>
      <div className="flex min-h-72 w-full max-w-md flex-col justify-between gap-6">
        <Tabs defaultValue="films">
          <TabsList>
            <TabsTrigger value="films">Films</TabsTrigger>
            <TabsTrigger value="guests">Guests</TabsTrigger>
          </TabsList>
          <TabsContent value="films" className="pt-3">
            <Films />
          </TabsContent>
          <TabsContent value="guests" className="pt-3 text-muted-foreground text-sm">
            Twelve people have been invited, and nine are coming.
          </TabsContent>
        </Tabs>
        <TaskTray position="static" className="ms-auto" />
      </div>
    </TaskTrayProvider>
  );
}
