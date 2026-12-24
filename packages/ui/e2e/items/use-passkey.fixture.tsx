import { usePasskey } from "glowyx-ui";
import { useState } from "react";

const challenge = () => crypto.randomUUID().replaceAll("-", "");

/** Makes a passkey and signs in with it, with a server that only looks at who answers. */
export function Account() {
  const [log, setLog] = useState<string[]>([]);
  const { support, create, signIn, pending, failure } = usePasskey({
    suggest: true,
    getSignInOptions: async () => {
      setLog((last) => [...last, "options"]);
      return { challenge: challenge() };
    },
    getCreateOptions: async () => ({
      challenge: challenge(),
      rp: { name: "Test" },
      user: { id: "YWRh", name: "ada", displayName: "Ada" },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
    }),
    onCredential: async (credential, action) => {
      const { response } = credential;
      const who = "userHandle" in response ? response.userHandle : "";
      const { type } = JSON.parse(
        atob(response.clientDataJSON.replace(/-/g, "+").replace(/_/g, "/")),
      );
      setLog((last) => [...last, `${action} ${type} ${who}`.trim()]);
    },
  });
  return (
    <>
      <input aria-label="Email" autoComplete="username webauthn" />
      <button type="button" aria-busy={pending} onClick={create}>
        Create
      </button>
      <button type="button" aria-busy={pending} onClick={signIn}>
        Sign in
      </button>
      <p data-testid="support">{support}</p>
      <p role="status">{failure ? `${failure.kind}: ${failure.message}` : ""}</p>
      <ol>
        {log.map((line, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: lines are only added
          <li key={index}>{line}</li>
        ))}
      </ol>
    </>
  );
}
