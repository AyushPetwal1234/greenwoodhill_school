import type { Status } from "@/content/school";

export type { Status };

/** Any value that may still be unconfirmed. Everything not "real" must show the ToConfirm badge. */
export type Tagged<T> = T & { status: Status };
