import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import {
  checkDrinkPhoto,
  imageMime,
  JimengError,
  submitDrinkPhoto,
} from "./jimeng";
import type { DiyPhotoStatus } from "./orders";
import { editTavern, readTavern, type Tavern } from "./store";

const directory = join(process.cwd(), ".sentia", "diy-photos");
const inFlight = new Set<string>();
const workers = new Set<string>();

function ownedCreation(tavern: Tavern, customer: string, id: string) {
  return tavern.creations.find(
    (entry) => entry.id === id && entry.customer === customer,
  );
}

function saveStatus(
  customer: string,
  id: string,
  photo: DiyPhotoStatus,
  task?: string,
) {
  return editTavern((data) => {
    const creation = ownedCreation(data, customer, id);
    if (!creation) return;
    creation.photo = photo;
    creation.photoTask = task ? { id: task, startedAt: Date.now() } : undefined;
    return photo;
  });
}

function logFailure(error: unknown) {
  console.warn(
    "Sentia 自调照片",
    error instanceof JimengError ? error.message : "保存图片失败",
  );
}

export async function startDiyPhoto(
  tavern: Tavern,
  customer: string,
  id: string,
  name: string,
): Promise<DiyPhotoStatus | undefined> {
  const creation = ownedCreation(tavern, customer, id);
  if (!creation) return;
  const draft = tavern.drafts.find(
    (entry) => entry.id === id && entry.customer === customer,
  );
  const valid =
    draft && draft.expiresAt > Date.now() && draft.revision === tavern.revision;
  if (
    valid &&
    name &&
    (creation.name !== name || draft.custom.review.name !== name)
  )
    editTavern((data) => {
      const current = ownedCreation(data, customer, id);
      const currentDraft = data.drafts.find(
        (entry) => entry.id === id && entry.customer === customer,
      );
      if (current && currentDraft) {
        current.name = name;
        currentDraft.custom.review.name = name;
      }
    });
  if (creation.photo === "ready" || creation.photo === "pending")
    return creation.photo;
  if (inFlight.has(id)) return "pending";
  const ordered = tavern.orders.some(
    (order) =>
      order.customer === customer &&
      order.items.some((item) => item.creationId === id),
  );
  if (!valid && !ordered && creation.photo !== "failed") return;

  inFlight.add(id);
  try {
    const task = await submitDrinkPhoto(creation);
    return saveStatus(customer, id, "pending", task);
  } catch (error) {
    logFailure(error);
    return saveStatus(customer, id, "failed");
  } finally {
    inFlight.delete(id);
  }
}

async function refreshDiyPhoto(
  tavern: Tavern,
  customer: string,
  id: string,
): Promise<DiyPhotoStatus | undefined> {
  const creation = ownedCreation(tavern, customer, id);
  if (creation?.photo !== "pending" || !creation.photoTask || inFlight.has(id))
    return creation?.photo;
  const expired = Date.now() - creation.photoTask.startedAt >= 5 * 60_000;
  inFlight.add(id);
  try {
    const bytes = await checkDrinkPhoto(creation.photoTask.id);
    if (!bytes) return expired ? saveStatus(customer, id, "failed") : "pending";

    await mkdir(directory, { recursive: true, mode: 0o700 });
    const path = join(directory, id);
    await writeFile(`${path}.tmp`, bytes, { mode: 0o600 });
    await rename(`${path}.tmp`, path);
    return saveStatus(customer, id, "ready");
  } catch (error) {
    if (error instanceof JimengError && error.retryable && !expired)
      return "pending";
    logFailure(error);
    return saveStatus(customer, id, "failed");
  } finally {
    inFlight.delete(id);
  }
}

export async function finishDiyPhoto(customer: string, id: string) {
  if (workers.has(id)) return;
  workers.add(id);
  const deadline = Date.now() + 90_000;
  try {
    while (Date.now() < deadline) {
      await wait(3500);
      if ((await refreshDiyPhoto(readTavern(), customer, id)) !== "pending")
        return;
    }
  } finally {
    workers.delete(id);
  }
}

export async function readDiyPhoto(
  tavern: Tavern,
  customer: string,
  id: string,
) {
  if (ownedCreation(tavern, customer, id)?.photo !== "ready") return;
  const bytes = await readFile(join(directory, id)).catch(() => undefined);
  if (!bytes) return;
  const mime = imageMime(bytes);
  if (mime) return { bytes: new Uint8Array(bytes), mime };
}
