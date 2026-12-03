/**
 * Demo portal state in web/data/student.json (git-ignored; D1 row on Cloudflare, see
 * src/lib/demo-store.ts): which homework each student marked done.
 * Writes are serialised (same pattern as src/app/api/forms/route.ts).
 */
import { getJson, putJson } from "@/lib/demo-store";

const FILE = "student.json";

type StudentState = { homework: Record<string, boolean>; updatedAt?: string };
type Store = Record<string, StudentState>;

async function readAll(): Promise<Store> {
  const parsed = await getJson<Store>(FILE);
  return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
}

let queue: Promise<unknown> = Promise.resolve();

export async function getHomeworkDone(studentId: string): Promise<Record<string, boolean>> {
  await queue.catch(() => undefined);
  return (await readAll())[studentId]?.homework ?? {};
}

export async function setHomeworkDone(studentId: string, id: string, done: boolean): Promise<Record<string, boolean>> {
  const job = queue.then(async () => {
    const all = await readAll();
    const cur = all[studentId] ?? { homework: {} };
    const homework = { ...cur.homework };
    if (done) homework[id] = true;
    else delete homework[id];
    all[studentId] = { homework, updatedAt: new Date().toISOString() };
    await putJson(FILE, all);
    return homework;
  });
  queue = job.catch(() => undefined);
  return job;
}
