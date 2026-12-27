"use client";

import { Button, useLoad } from "glowyx-ui";

/** Counts what reaches the server. */
let requests = 0;

async function fetchTeam() {
  requests += 1;
  const at = requests;
  await new Promise((resolve) => setTimeout(resolve, 800));
  return { people: ["Mira Holt", "Jonas Berg", "Ines Kaya"], request: at };
}

function Names() {
  const { data } = useLoad("team", fetchTeam);
  return <p className="min-h-5 text-sm">{data?.people.join(", ") ?? "Loading"}</p>;
}

function Count() {
  const { data } = useLoad("team", fetchTeam);
  return (
    <p className="min-h-5 text-muted-foreground text-sm">
      {data ? `Both parts share request ${data.request}` : "Loading"}
    </p>
  );
}

export default function UseLoadShared() {
  const { status, reload } = useLoad("team", fetchTeam);

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <Names />
      <Count />
      <Button variant="outline" loading={status === "loading"} onClick={() => void reload()}>
        Ask again
      </Button>
    </div>
  );
}
