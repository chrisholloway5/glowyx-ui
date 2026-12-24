import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import type * as ours from "./passkey-json.js";
import { readCreationOptions, readRequestOptions, writeCredential } from "./passkey-json.js";

const bytes = (...values: number[]) => new Uint8Array(values).buffer;
/** 251, 255 and 254 are "-__-" in this alphabet, and "+//+" in the ordinary one. */
const odd = bytes(251, 255, 254);
const list = (source: unknown) => [...new Uint8Array(source as ArrayBuffer)];

afterEach(() => vi.unstubAllGlobals());

describe("without the browser's own functions", () => {
  it("turns the text of the options into buffers", () => {
    vi.stubGlobal("PublicKeyCredential", class {});
    const request = readRequestOptions({
      challenge: "-__-",
      rpId: "example.com",
      allowCredentials: [{ id: "AQ", type: "public-key" }],
    });
    expect(list(request.challenge)).toEqual([251, 255, 254]);
    expect(request.rpId).toBe("example.com");
    expect(list(request.allowCredentials?.[0]?.id)).toEqual([1]);

    const creation = readCreationOptions({
      challenge: "AQI",
      rp: { name: "Example" },
      user: { id: "Aw", name: "ada", displayName: "Ada" },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }],
    });
    expect(list(creation.challenge)).toEqual([1, 2]);
    expect(list(creation.user.id)).toEqual([3]);
    expect(creation.user.name).toBe("ada");
    expect(creation.excludeCredentials).toEqual([]);
  });

  it("turns both kinds of answers into text", () => {
    const common = {
      id: "-__-",
      rawId: odd,
      type: "public-key",
      authenticatorAttachment: null,
      getClientExtensionResults: () => ({}),
    };
    const signedIn = writeCredential({
      ...common,
      response: {
        clientDataJSON: bytes(1),
        authenticatorData: bytes(2),
        signature: bytes(3),
        userHandle: null,
      },
    } as unknown as PublicKeyCredential);
    expect(JSON.parse(JSON.stringify(signedIn))).toEqual({
      id: "-__-",
      rawId: "-__-",
      type: "public-key",
      clientExtensionResults: {},
      response: { clientDataJSON: "AQ", authenticatorData: "Ag", signature: "Aw" },
    });

    const made = writeCredential({
      ...common,
      // A password manager's own object, whose method fails.
      toJSON: () => {
        throw new TypeError("Illegal invocation");
      },
      response: {
        clientDataJSON: bytes(1),
        attestationObject: bytes(4),
        getTransports: () => ["internal"],
      },
    } as unknown as PublicKeyCredential);
    expect(JSON.parse(JSON.stringify(made)).response).toEqual({
      clientDataJSON: "AQ",
      attestationObject: "BA",
      transports: ["internal"],
    });
  });
});

it("leaves the work to the browser where it can do it", () => {
  const parseRequestOptionsFromJSON = vi.fn(() => ({ challenge: odd }));
  vi.stubGlobal("PublicKeyCredential", { parseRequestOptionsFromJSON });
  expect(readRequestOptions({ challenge: "-__-" })).toEqual({ challenge: odd });
  const toJSON = () => ({ id: "own" });
  expect(writeCredential({ toJSON } as unknown as PublicKeyCredential)).toEqual({ id: "own" });
});

// The type check reads this. Both ways, so that what a server's library calls by these names fits.
it("has the shapes that TypeScript has for the same names", () => {
  expectTypeOf<ours.PublicKeyCredentialRequestOptionsJSON>().toExtend<PublicKeyCredentialRequestOptionsJSON>();
  expectTypeOf<PublicKeyCredentialRequestOptionsJSON>().toExtend<ours.PublicKeyCredentialRequestOptionsJSON>();
  expectTypeOf<ours.PublicKeyCredentialCreationOptionsJSON>().toExtend<PublicKeyCredentialCreationOptionsJSON>();
  expectTypeOf<PublicKeyCredentialCreationOptionsJSON>().toExtend<ours.PublicKeyCredentialCreationOptionsJSON>();
  expectTypeOf<ours.AuthenticationResponseJSON>().toExtend<AuthenticationResponseJSON>();
  expectTypeOf<AuthenticationResponseJSON>().toExtend<ours.AuthenticationResponseJSON>();
  expectTypeOf<ours.RegistrationResponseJSON>().toExtend<RegistrationResponseJSON>();
  expectTypeOf<RegistrationResponseJSON>().toExtend<ours.RegistrationResponseJSON>();
});
