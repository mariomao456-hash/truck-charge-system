import type { UserStatus } from "@/generated/prisma/client";

export function formatFinanceUserResponse(user: {
  id: string;
  account: string;
  displayPassword: string | null;
  status: UserStatus;
  createdAt: Date;
}) {
  return {
    id: user.id,
    account: user.account,
    password: user.displayPassword ?? "",
    status: user.status,
    createdAt: user.createdAt.toISOString(),
  };
}
