import { SetMetadata } from "@nestjs/common";
import { AppModule as AppModuleEnum } from "@prisma/client";

// Usage: @RequirePermission(AppModule.PAYROLL, "edit")
// Checked against RolePermission (canView/canEdit/canDelete) — the same matrix
// as permissions{} in the old app's Settings > Roles & Permissions tab.
export const PERMISSION_KEY = "permission";
export type PermissionAction = "view" | "edit" | "delete";
export const RequirePermission = (appModule: AppModuleEnum, action: PermissionAction) =>
  SetMetadata(PERMISSION_KEY, { module: appModule, action });
