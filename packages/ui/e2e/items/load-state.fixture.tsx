import { LoadState, type LoadStateProps } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

type Status = LoadStateProps["status"];

function App() {
  const [status, setStatus] = useState<Status>("success");
  const [refetching, setRefetching] = useState(false);
  return (
    <main>
      {(["pending", "success", "error"] as const).map((next) => (
        <button key={next} type="button" onClick={() => setStatus(next)}>
          {next}
        </button>
      ))}
      <button type="button" onClick={() => setRefetching(true)}>
        refetch
      </button>
      <LoadState
        label="Orders"
        status={status}
        refetching={refetching}
        // Without it a refetch would show the skeleton too.
        keepContent={refetching}
        onRetry={() => setStatus("success")}
      >
        <div style={{ height: 420 }}>Forty orders</div>
      </LoadState>
      <p>After</p>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
