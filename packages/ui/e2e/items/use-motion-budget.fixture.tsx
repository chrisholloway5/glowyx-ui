import { useMotionBudget } from "glowyx-ui";
import { useState } from "react";

/** A page that can be given more to do than it can carry. */
export function Page() {
  const budget = useMotionBudget();
  const [isBusy, setIsBusy] = useState(false);
  const work = () => {
    setIsBusy(true);
    const toil = () => {
      const until = performance.now() + 70;
      while (performance.now() < until);
      requestAnimationFrame(toil);
    };
    requestAnimationFrame(toil);
  };
  return (
    <>
      <button type="button" onClick={work}>
        {isBusy ? "Busy" : "Work"}
      </button>
      <p role="status">{budget}</p>
    </>
  );
}
