import { PendingValue } from "glowyx-ui";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

/** Somebody else says yes: the test tells the window. */
function Approved() {
  const [pending, setPending] = useState<string | null>("14");
  useEffect(() => {
    const approve = () => setPending(null);
    addEventListener("approve", approve);
    return () => removeEventListener("approve", approve);
  }, []);
  return (
    <div data-testid="approved">
      <PendingValue value="12" pending={pending} by="Ben" />
    </div>
  );
}

function Cell() {
  return (
    <table style={{ width: 160, tableLayout: "fixed" }} data-testid="table">
      <tbody>
        <tr>
          <td>
            <PendingValue value={`€${"9".repeat(18)}`} pending={`€${"8".repeat(18)}`} by="Ben" />
          </td>
        </tr>
        <tr>
          <td style={{ textAlign: "end" }}>
            <PendingValue layout="stack" value="€9" pending="€8" by="Ben" />
          </td>
        </tr>
      </tbody>
    </table>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <>
      <Cell />
      <Approved />
    </>,
  );
