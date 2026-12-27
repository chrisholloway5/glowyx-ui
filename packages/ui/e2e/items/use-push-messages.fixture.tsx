// A page without a service worker, as the browser has it: what it says, and that nobody is asked.
import { usePushMessages } from "glowyx-ui";

export function Messages() {
  const { status, pending, error, subscribe } = usePushMessages({
    publicKey:
      "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM",
    save: () => undefined,
  });
  return (
    <>
      <button type="button" onClick={subscribe}>
        Turn on
      </button>
      <output>{pending ? "pending" : (error?.message ?? status)}</output>
    </>
  );
}
