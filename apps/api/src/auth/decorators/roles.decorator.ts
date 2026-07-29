import { SetMetadata } from "@nestjs/common";

// Usage: @Roles("Administrator", "HR Manager")
export const ROLES_KEY = "roles";
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
