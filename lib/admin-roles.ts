import type { AdminRole } from "@/generated/prisma/client";

/** What each admin role may do, shown on the Admin logins page. Keep in step with the requireAdmin([...]) checks. */
export const ROLE_INFO: Record<AdminRole, { label: string; can: string }> = {
  OWNER: { label: "Owner", can: "Everything, including adding and removing admin logins." },
  MANAGER: { label: "Manager", can: "Everything except admin logins and permanently deleting products." },
  STAFF: { label: "Staff", can: "Orders, stock and the dashboard. Cannot change products or the website." },
};

export const ADMIN_ROLES = Object.keys(ROLE_INFO) as AdminRole[];
