import { PendingValue } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Cell() {
  return (
    <table style={{ width: 160, tableLayout: "fixed" }} data-testid="table">
      <tbody>
        <tr>
          <td>
            <PendingValue value={`€${"9".repeat(18)}`} pending={`€${"8".repeat(18)}`} />
          </td>
        </tr>
      </tbody>
    </table>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Cell />);
