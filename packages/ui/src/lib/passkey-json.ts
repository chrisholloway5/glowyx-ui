/**
 * Passkey options and answers as JSON, for browsers that can't turn them into buffers and back by
 * themselves. Extensions stay as they are: those with buffers of their own, such as largeBlob, need a
 * browser that can. Kept free of "use client".
 */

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
