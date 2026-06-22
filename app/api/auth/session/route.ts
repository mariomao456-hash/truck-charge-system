import { getSessionUser } from "@/lib/auth";
import { jsonOk } from "@/lib/api-utils";
import { userRoleLabels } from "@/lib/auth-config";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return jsonOk({ user: null });
  }

  return jsonOk({
    user: {
      id: user.id,
      account: user.account,
      role: user.role,
      roleLabel: userRoleLabels[user.role],
      driverName: user.driverName,
      organizationId: user.organizationId,
      organizationName: user.organizationName,
    },
  });
}
