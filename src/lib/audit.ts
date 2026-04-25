import { prisma } from "./prisma";

export async function logAudit(
  userId: string,
  action: string,
  targetTable: string,
  targetId: string | null,
  payload?: object
) {
  await prisma.auditLog.create({
    data: {
      user_id: userId,
      action,
      target_table: targetTable,
      target_id: targetId,
      payload: payload ? JSON.stringify(payload) : null,
    },
  });
}
