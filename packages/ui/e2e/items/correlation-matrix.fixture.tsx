// Few measures in a wide card, for correlation-matrix.spec.ts.
import { createRoot } from "react-dom/client";
import { CorrelationMatrix } from "../../src/components/charts/correlation-matrix.js";

const matrixOf = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    Array.from({ length: count }, (_, j) => (i === j ? 1 : -0.62)),
  );

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ padding: 16 }}>
    {[2, 3, 4, 5, 6, 7, 8].flatMap((count) =>
      (["lower", "upper", "full"] as const).flatMap((part) =>
        [false, true].map((diagonal) => (
          <CorrelationMatrix
            key={`${count} ${part} ${diagonal}`}
            className="w-full"
            names={Array.from({ length: count }, (_, i) => `Measure ${i + 1}`)}
            matrix={matrixOf(count)}
            part={part}
            diagonal={diagonal}
            label={`${count} measures, ${part}${diagonal ? ", diagonal" : ""}`}
            locale="en-US"
          />
        )),
      ),
    )}
  </main>,
);
