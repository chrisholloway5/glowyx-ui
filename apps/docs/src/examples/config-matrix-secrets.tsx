"use client";

import { ConfigMatrix } from "glowyx-ui";

const places = [
  { id: "test", label: "Test" },
  { id: "live", label: "Live" },
];

export default function ConfigMatrixSecrets() {
  return (
    <ConfigMatrix
      places={places}
      expected={(setting) => (setting.key === "DATABASE_HOST" ? "different" : "same")}
      settings={[
        { key: "DATABASE_HOST", group: "Database", values: { test: "db.test", live: "db.test" } },
        {
          key: "DATABASE_PASSWORD",
          group: "Database",
          secret: true,
          description: "Compared by a fingerprint",
          values: { test: "print-aa11", live: "print-bb22" },
        },
      ]}
      className="w-full"
    />
  );
}
