import { Result, ResultActions, ResultDetails, ResultIcon, ResultTitle } from "glowyx-ui";
import { useState } from "react";

const id = `req_${"7Q2mN8vX".repeat(8)}`;

export function Sent() {
  const [sent, setSent] = useState(false);
  const [times, setTimes] = useState(0);
  return (
    <>
      {sent ? (
        <Result focusOnMount data-times={times}>
          <ResultIcon />
          <ResultTitle>Sent</ResultTitle>
          <ResultDetails>
            Request <code>{id}</code>
          </ResultDetails>
          <ResultActions>
            <button type="button" onClick={() => setTimes(times + 1)}>
              Again
            </button>
          </ResultActions>
        </Result>
      ) : (
        <div style={{ height: 400 }} />
      )}
      <button type="button" onClick={() => setSent(true)}>
        Send
      </button>
      <div style={{ height: 2000 }} />
    </>
  );
}

/** In a place that stays as high as it was, with its button far below the result. */
export function SentFromFarBelow() {
  const [sent, setSent] = useState(false);
  return (
    <>
      <div style={{ height: 3000 }}>
        {sent && (
          <Result focusOnMount>
            <ResultIcon />
            <ResultTitle>Sent</ResultTitle>
          </Result>
        )}
      </div>
      <button type="button" onClick={() => setSent(true)}>
        Send
      </button>
    </>
  );
}
