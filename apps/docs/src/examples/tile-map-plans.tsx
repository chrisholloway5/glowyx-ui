"use client";

import { TileMap } from "glowyx-ui";
import { useState } from "react";

const plans = {
  self: "AK AZ HI ID KS ME MT ND NE NM OK SD UT VT WV WY AR MS",
  partner: "AL CO CT DC DE IA IN KY LA MD MN MO NH NV OR RI SC TN WI",
  team: "CA FL GA IL MA MI NC NJ NY OH PA TX VA WA",
};
const regions = Object.entries(plans).flatMap(([kind, states]) =>
  states.split(" ").map((state) => ({ state, kind })),
);

export default function TileMapPlans() {
  const [state, setState] = useState<string | null>("CO");

  return (
    <TileMap
      data={regions}
      index="state"
      series={{ key: "kind", label: "Sold by" }}
      categories={[
        { key: "team", label: "Our own team" },
        { key: "partner", label: "A partner" },
        { key: "self", label: "Online only" },
      ]}
      layout="us-states"
      value={state}
      onValueChange={setState}
      label="How each state buys from us"
      showLabel
      locale="en-US"
      className="mx-auto"
    />
  );
}
