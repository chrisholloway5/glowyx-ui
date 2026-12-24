/**
 * Passkey options and answers as JSON, for browsers that can't turn them into buffers and back by
 * themselves. Extensions stay as they are: those with buffers of their own, such as largeBlob, need a
 * browser that can. Kept free of "use client".
 */

/*
 * The shapes and their names are the standard's. TypeScript has all of them by itself since 6.0, and the
 * type check of an app with an older one reads this file too. Partial, and no `| undefined`: JSON can
 * leave a key out, but has a value for every key it has.
 */

type KeyValues = { first: string } & Partial<{ second: string }>;

type PublicKeyCredentialDescriptorJSON = { id: string; type: string } & Partial<{
  transports: string[];
}>;

type ExtensionInputs = Partial<{
  appid: string;
  credProps: boolean;
  largeBlob: Partial<{ read: boolean; support: string; write: string }>;
  prf: Partial<{ eval: KeyValues; evalByCredential: Record<string, KeyValues> }>;
}>;

type ExtensionOutputs = Partial<{
  appid: boolean;
  credProps: Partial<{ rk: boolean }>;
  largeBlob: Partial<{ blob: string; supported: boolean; written: boolean }>;
  prf: Partial<{ enabled: boolean; results: KeyValues }>;
}>;

/** What a server sends for signing in. */
export type PublicKeyCredentialRequestOptionsJSON = { challenge: string } & Partial<{
  allowCredentials: PublicKeyCredentialDescriptorJSON[];
  extensions: ExtensionInputs;
  hints: string[];
  rpId: string;
  timeout: number;
  userVerification: string;
}>;

/** What a server sends for a new passkey. */
export type PublicKeyCredentialCreationOptionsJSON = {
  challenge: string;
  pubKeyCredParams: PublicKeyCredentialParameters[];
  rp: PublicKeyCredentialRpEntity;
  user: { id: string; name: string; displayName: string };
} & Partial<{
  attestation: string;
  authenticatorSelection: AuthenticatorSelectionCriteria;
  excludeCredentials: PublicKeyCredentialDescriptorJSON[];
  extensions: ExtensionInputs;
  hints: string[];
  timeout: number;
}>;

type Answer<Response> = {
  id: string;
  rawId: string;
  type: string;
  response: { clientDataJSON: string; authenticatorData: string } & Response;
  clientExtensionResults: ExtensionOutputs;
} & Partial<{ authenticatorAttachment: string }>;

/** What a server gets from signing in. */
export type AuthenticationResponseJSON = Answer<
  { signature: string } & Partial<{ userHandle: string }>
>;

/** What a server gets for a new passkey. */
export type RegistrationResponseJSON = Answer<
  { attestationObject: string; publicKeyAlgorithm: number; transports: string[] } & Partial<{
    publicKey: string;
  }>
>;

function toBuffer(text: string): ArrayBuffer {
  const bytes = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bytes, (sign) => sign.charCodeAt(0)).buffer;
}

function toText(buffer: ArrayBuffer): string {
  let bytes = "";
  for (const byte of new Uint8Array(buffer)) bytes += String.fromCharCode(byte);
  return btoa(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const toDescriptors = (list: readonly PublicKeyCredentialDescriptorJSON[] = []) =>
  list.map((each) => ({ ...each, id: toBuffer(each.id) }) as PublicKeyCredentialDescriptor);

/** The options for signing in, with buffers where the server wrote text. */
export function readRequestOptions(
  json: PublicKeyCredentialRequestOptionsJSON,
): PublicKeyCredentialRequestOptions {
  if (PublicKeyCredential.parseRequestOptionsFromJSON) {
    return PublicKeyCredential.parseRequestOptionsFromJSON(json);
  }
  return {
    ...json,
    challenge: toBuffer(json.challenge),
    allowCredentials: toDescriptors(json.allowCredentials),
  } as unknown as PublicKeyCredentialRequestOptions;
}

/** The options for making a passkey, with buffers where the server wrote text. */
export function readCreationOptions(
  json: PublicKeyCredentialCreationOptionsJSON,
): PublicKeyCredentialCreationOptions {
  if (PublicKeyCredential.parseCreationOptionsFromJSON) {
    return PublicKeyCredential.parseCreationOptionsFromJSON(json);
  }
  return {
    ...json,
    challenge: toBuffer(json.challenge),
    user: { ...json.user, id: toBuffer(json.user.id) },
    excludeCredentials: toDescriptors(json.excludeCredentials),
  } as unknown as PublicKeyCredentialCreationOptions;
}

/** What the browser gave, as the text a server reads. */
export function writeCredential(
  credential: PublicKeyCredential,
): AuthenticationResponseJSON | RegistrationResponseJSON {
  try {
    return credential.toJSON();
  } catch {
    // An older browser, or a password manager whose own object has no such method, or a broken one.
  }
  const answer = credential.response as Partial<AuthenticatorAssertionResponse> &
    Partial<AuthenticatorAttestationResponse>;
  const response: Record<string, unknown> = {
    clientDataJSON: toText(credential.response.clientDataJSON),
  };
  if (answer.attestationObject) {
    response.attestationObject = toText(answer.attestationObject);
    response.transports = answer.getTransports?.() ?? [];
    response.publicKeyAlgorithm = answer.getPublicKeyAlgorithm?.();
    const data = answer.getAuthenticatorData?.();
    if (data) response.authenticatorData = toText(data);
    const key = answer.getPublicKey?.();
    if (key) response.publicKey = toText(key);
  } else {
    if (answer.authenticatorData) response.authenticatorData = toText(answer.authenticatorData);
    if (answer.signature) response.signature = toText(answer.signature);
    if (answer.userHandle) response.userHandle = toText(answer.userHandle);
  }
  return {
    id: credential.id,
    rawId: toText(credential.rawId),
    type: credential.type,
    authenticatorAttachment: credential.authenticatorAttachment ?? undefined,
    clientExtensionResults: credential.getClientExtensionResults(),
    response,
  } as unknown as AuthenticationResponseJSON | RegistrationResponseJSON;
}
