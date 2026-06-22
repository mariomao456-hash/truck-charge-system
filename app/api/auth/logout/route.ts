import { cookies } from "next/headers";
import {
  AUTH_ACCOUNT_COOKIE,
  AUTH_ORG_ID_COOKIE,
  AUTH_ORG_NAME_COOKIE,
  AUTH_ROLE_COOKIE,
  AUTH_USER_ID_COOKIE,
} from "@/lib/auth-config";
import { jsonOk } from "@/lib/api-utils";
import { DRIVER_SESSION_COOKIE } from "@/lib/driver-session";

export async function POST() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_USER_ID_COOKIE);
  cookieStore.delete(AUTH_ROLE_COOKIE);
  cookieStore.delete(AUTH_ACCOUNT_COOKIE);
  cookieStore.delete(AUTH_ORG_ID_COOKIE);
  cookieStore.delete(AUTH_ORG_NAME_COOKIE);
  cookieStore.delete(DRIVER_SESSION_COOKIE);

  return jsonOk({ loggedOut: true });
}
