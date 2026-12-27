"use client";

import { Button, WaveText } from "glowyx-ui";
import { useState } from "react";

export default function WaveTextLoading() {
  const [loading, setLoading] = useState(true);

  return (
    <div className="flex items-center gap-4">
      <p role="status" className="w-40">
        {loading ? <WaveText>Asking the harbour</WaveText> : "Berth 14 is free"}
      </p>
      <Button variant="outline" size="sm" onClick={() => setLoading(!loading)}>
        {loading ? "Finish" : "Ask again"}
      </Button>
    </div>
  );
}
