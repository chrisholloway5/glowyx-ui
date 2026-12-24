import { useResend } from "glowyx-ui";

export function Mail() {
  const { resend, waiting, seconds, sent } = useResend({
    send: async () => {},
    id: "e2e-mail",
    waits: [1, 600],
  });
  return (
    <>
      <button type="button" onClick={resend}>
        Send again
      </button>
      <p>{waiting ? `Wait ${seconds}` : "Ready"}</p>
      <p role="status">{sent}</p>
    </>
  );
}
