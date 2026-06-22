import { cookies } from "next/headers";

export const DRIVER_SESSION_COOKIE = "current_driver_id";

export async function getCurrentDriverId(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(DRIVER_SESSION_COOKIE)?.value ?? null;
}
