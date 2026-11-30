import test from "node:test";
import assert from "node:assert/strict";
import {
  decryptSecretText,
  encryptSecretText,
  signToken,
  verifyToken,
} from "../worker/src/crypto.ts";

test("signToken and verifyToken handle valid and tampered JWTs", async () => {
  const secret = "test-session-secret-key-32-chars";
  const token = await signToken(
    { sub: 12345, login: "o_o1112", exp: Date.now() + 60_000 },
    secret
  );
  const decoded = await verifyToken<{ sub: number; login: string; exp: number }>(token, secret);
  assert.equal(decoded?.sub, 12345);
  assert.equal(decoded?.login, "o_o1112");

  const tampered = token.slice(0, -4) + "aaaa";
  assert.equal(await verifyToken(tampered, secret), null);
});

test("verifyToken rejects expired tokens", async () => {
  const secret = "test-session-secret-key-32-chars";
  const expired = await signToken({ sub: 1, exp: Date.now() - 1000 }, secret);
  assert.equal(await verifyToken(expired, secret), null);
});

test("encryptSecretText and decryptSecretText round-trip OAuth tokens via AES-GCM", async () => {
  const encKey = "test-encryption-secret-key-xyz";
  const oauthToken = "gho_example_secret_token_987654";
  const cipher = await encryptSecretText(oauthToken, encKey);
  assert.equal(cipher.includes(oauthToken), false);
  const plain = await decryptSecretText(cipher, encKey);
  assert.equal(plain, oauthToken);
});
