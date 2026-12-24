"use client";

import { DotMap } from "glowyx-ui";
import { useState } from "react";

const places = [
  { id: "rtm", name: "Rotterdam", note: "Warehouse", longitude: 4.5, latitude: 51.9 },
  { id: "osa", name: "Osaka", note: "Warehouse", longitude: 135.5, latitude: 34.7 },
  { id: "bos", name: "Boston", note: "2 days", longitude: -71.1, latitude: 42.4 },
  { id: "los", name: "Lagos", note: "4 days", longitude: 3.4, latitude: 6.5 },
  { id: "dxb", name: "Dubai", note: "2 days", longitude: 55.3, latitude: 25.2 },
  { id: "scl", name: "Santiago", note: "5 days", longitude: -70.7, latitude: -33.4 },
  { id: "yvr", name: "Vancouver", note: "3 days", longitude: -123.1, latitude: 49.3 },
  { id: "akl", name: "Auckland", note: "4 days", longitude: 174.8, latitude: -36.9 },
];

const routes = [
  { from: "rtm", to: "bos" },
  { from: "rtm", to: "los" },
  { from: "rtm", to: "dxb" },
  { from: "rtm", to: "scl" },
  { from: "osa", to: "yvr" },
  { from: "osa", to: "akl" },
];

export default function DotMapArcs() {
  const [place, setPlace] = useState<string | null>("osa");

  return (
    <DotMap
      points={places}
      links={routes}
      value={place}
      onValueChange={setPlace}
      pulse="selected"
      label="Where our orders go"
      linksLabel="Ships to"
      size="lg"
      density="fine"
      className="mx-auto"
    />
  );
}
