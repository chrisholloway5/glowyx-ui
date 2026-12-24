"use client";

import { Poll } from "glowyx-ui";
import { useState } from "react";

const start = [
  { id: "bike", label: "Covered bicycle stands", votes: 41 },
  { id: "bench", label: "Benches in the shade", votes: 37 },
  { id: "herbs", label: "A bed of herbs for everyone", votes: 22 },
];

export default function PollSeveral() {
  const [options, setOptions] = useState(start);

  return (
    <Poll
      question="What should the courtyard get first?"
      options={options}
      multiple={2}
      total={63}
      onAddOption={(label) => setOptions((all) => [...all, { id: label, label, votes: 0 }])}
      surface="card"
      className="w-full max-w-md"
    />
  );
}
