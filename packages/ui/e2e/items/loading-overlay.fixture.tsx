import { LoadingOverlay, LoadingOverlayIndicator } from "glowyx-ui";
import { useState } from "react";

/** The work starts with a button inside and ends with one outside. */
export function Form() {
  const [loading, setLoading] = useState(false);
  const [presses, setPresses] = useState(0);
  return (
    <div>
      <LoadingOverlay loading={loading} label="Saving" doneLabel="Saved" className="w-80">
        <input aria-label="Name" />
        <button type="button" onClick={() => setPresses(presses + 1)}>
          Count
        </button>
        <button type="button" onClick={() => setLoading(true)}>
          Save
        </button>
      </LoadingOverlay>
      <p data-testid="presses">{presses}</p>
      <button type="button" onClick={() => setLoading(false)}>
        Finish
      </button>
    </div>
  );
}

export function WithCancel() {
  const [loading, setLoading] = useState(false);
  return (
    <LoadingOverlay
      loading={loading}
      delay={0}
      className="h-60 w-80"
      indicator={
        <LoadingOverlayIndicator>
          <button type="button" onClick={() => setLoading(false)}>
            Cancel
          </button>
        </LoadingOverlayIndicator>
      }
    >
      <button type="button" onClick={() => setLoading(true)}>
        Upload
      </button>
      <button type="button">Other</button>
    </LoadingOverlay>
  );
}

/** Nothing has come yet that it could cover. */
export function Empty() {
  const [loading, setLoading] = useState(true);
  return (
    <>
      <LoadingOverlay loading={loading} delay={0} minimum={0} />
      <button type="button" onClick={() => setLoading(false)}>
        Finish
      </button>
    </>
  );
}

/** Three windows high. */
export function Long() {
  return (
    <LoadingOverlay loading delay={0} label="Sorting" showLabel>
      <div style={{ height: 1800 }}>Rows</div>
    </LoadingOverlay>
  );
}
