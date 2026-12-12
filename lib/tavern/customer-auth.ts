import "server-only";
import {
  createHash,
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { editTavern, readTavern, type Tavern } from "./store";

const deriveKey = promisify(scrypt) as (
  password: string,
  salt: string,
  keylen: number,
  options: { N: number; r: number; p: number; maxmem: number },
) => Promise<Buffer>;
const demo = { id: "demo:sentia", username: "sentia" };
const fallbackSalt = randomBytes(16).toString("hex");
const fallbackKey = randomBytes(64);
const attempts = new Map<string, { count: number; until: number }>();
const attemptWindow = 10 * 60_000;
export const customerCookie = "sentia_customer";
export const customerSessionSeconds = 7 * 24 * 3600;

type Registration = { gender: string; birthDate: string };

function demoPasswordHash() {
  const hash = process.env.SENTIA_DEMO_PASSWORD_HASH;
  return hash && /^[0-9a-f]{32}:[0-9a-f]{128}$/.test(hash) ? hash : undefined;
}

async function passwordKey(password: string, salt: string) {
  return deriveKey(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024,
  });
}

function sessionHash(token?: string) {
  return token && /^[0-9a-f]{64}$/.test(token)
    ? createHash("sha256").update(token).digest("hex")
    : undefined;
}

export function getCustomer(data: Tavern, token?: string) {
  const hash = sessionHash(token);
  if (!hash) return;
  const session = data.sessions.find(
    (entry) => entry.tokenHash === hash && entry.expiresAt > Date.now(),
  );
  if (!session) return;
  if (session.customer === demo.id)
    return demoPasswordHash() ? demo : undefined;
  return data.accounts.find((entry) => entry.id === session.customer);
}

export function endCustomerSession(token?: string) {
  const hash = sessionHash(token);
  if (!hash) return;
  editTavern((data) => {
    data.sessions = data.sessions.filter((entry) => entry.tokenHash !== hash);
  });
}

export async function startCustomerSession(
  username: string,
  password: string,
  registration: Registration | undefined,
  previousToken?: string,
) {
  const now = Date.now();
  for (const [name, attempt] of attempts) {
    if (attempt.until <= now) attempts.delete(name);
  }
  const attempt = attempts.get(username) ?? {
    count: 0,
    until: now + attemptWindow,
  };
  if (attempt.count >= 8) return { status: "limited" } as const;
  attempt.count++;
  attempts.set(username, attempt);

  const account = readTavern().accounts.find(
    (entry) => entry.username === username,
  );
  const isDemo = username === demo.username;
  if (registration && (account || isDemo)) return { status: "taken" } as const;

  const savedHash = isDemo ? demoPasswordHash() : account?.passwordHash;
  const [savedSalt, savedKey] = savedHash?.split(":") ?? [];
  const salt = registration
    ? randomBytes(16).toString("hex")
    : (savedSalt ?? fallbackSalt);
  const key = await passwordKey(password, salt);
  if (
    !registration &&
    (!timingSafeEqual(
      key,
      savedKey ? Buffer.from(savedKey, "hex") : fallbackKey,
    ) ||
      !savedHash)
  )
    return { status: "invalid" } as const;

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const oldHash = sessionHash(previousToken);
  return editTavern((data) => {
    const customer = isDemo ? demo.id : (account?.id ?? randomUUID());
    if (registration) {
      if (data.accounts.some((entry) => entry.username === username))
        return { status: "taken" } as const;
      data.accounts.push({
        ...registration,
        id: customer,
        username,
        passwordHash: `${salt}:${key.toString("hex")}`,
      });
    }
    const time = Date.now();
    data.sessions = data.sessions.filter(
      (entry) => entry.expiresAt > time && entry.tokenHash !== oldHash,
    );
    data.sessions.push({
      customer,
      tokenHash,
      expiresAt: time + customerSessionSeconds * 1000,
    });
    attempts.delete(username);
    return { status: "ok", token } as const;
  });
}
