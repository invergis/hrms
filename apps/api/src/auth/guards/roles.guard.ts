import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "../decorators/roles.decorator";
import { PERMISSION_KEY, PermissionAction } from "../decorators/module-permission.decorator";

// Enforces both a coarse @Roles(...) check and, where present, the finer-grained
// @RequirePermission(module, action) check against the RolePermission matrix —
// the same two-layer model (role + per-module permission) as the old app's
// Settings > Roles & Permissions screen.
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const requiredPermission = this.reflector.getAllAndOverride<{ module: string; action: PermissionAction }>(
      PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles && !requiredPermission) return true;

    const { user } = context.switchToHttp().getRequest();
    if (!user) throw new ForbiddenException("Not authenticated.");

    if (requiredRoles && !requiredRoles.includes(user.role)) {
      throw new ForbiddenException(`Role '${user.role}' is not permitted to access this resource.`);
    }

    if (requiredPermission) {
      const perm = user.permissions?.find((p: any) => p.module === requiredPermission.module);
      const allowed =
        requiredPermission.action === "view"
          ? perm?.canView
          : requiredPermission.action === "edit"
            ? perm?.canEdit
            : perm?.canDelete;
      if (!allowed) {
        throw new ForbiddenException(
          `Your role does not have '${requiredPermission.action}' access to ${requiredPermission.module}.`,
        );
      }
    }

    return true;
  }
}
