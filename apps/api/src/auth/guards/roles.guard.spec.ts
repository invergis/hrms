import { ExecutionContext, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { RolesGuard } from "./roles.guard";

// Guard tests are the last line of defense against an accidental permission
// bypass — e.g. someone flipping a `||` to `&&`, or an empty permissions
// array being silently treated as "allow all". Each test targets exactly one
// way that bypass could happen.

function makeContext(user: any, roles?: string[], permission?: { module: string; action: string }) {
  const reflector = { getAllAndOverride: jest.fn() } as unknown as Reflector;
  (reflector.getAllAndOverride as jest.Mock)
    .mockImplementationOnce(() => roles)      // ROLES_KEY lookup
    .mockImplementationOnce(() => permission); // PERMISSION_KEY lookup

  const context = {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;

  return { reflector, context };
}

describe("RolesGuard", () => {
  it("allows the request when no @Roles or @RequirePermission decorator is present", () => {
    const { reflector, context } = makeContext({ role: "Employee" }, undefined, undefined);
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(context)).toBe(true);
  });

  it("throws if there is no authenticated user but a role is required", () => {
    const { reflector, context } = makeContext(undefined, ["Administrator"], undefined);
    const guard = new RolesGuard(reflector);
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it("rejects a user whose role is not in the allowed list", () => {
    const { reflector, context } = makeContext({ role: "Employee", permissions: [] }, ["Administrator"], undefined);
    const guard = new RolesGuard(reflector);
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it("allows a user whose role is in the allowed list", () => {
    const { reflector, context } = makeContext({ role: "Administrator", permissions: [] }, ["Administrator"], undefined);
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(context)).toBe(true);
  });

  it("rejects when the required module permission is missing entirely", () => {
    const user = { role: "Employee", permissions: [] }; // no PAYROLL entry at all
    const { reflector, context } = makeContext(user, undefined, { module: "PAYROLL", action: "view" });
    const guard = new RolesGuard(reflector);
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it("rejects when the module permission exists but the specific action is false", () => {
    const user = { role: "Payroll Officer", permissions: [{ module: "PAYROLL", canView: true, canEdit: false, canDelete: false }] };
    const { reflector, context } = makeContext(user, undefined, { module: "PAYROLL", action: "edit" });
    const guard = new RolesGuard(reflector);
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it("allows when the specific action is granted", () => {
    const user = { role: "Payroll Officer", permissions: [{ module: "PAYROLL", canView: true, canEdit: true, canDelete: false }] };
    const { reflector, context } = makeContext(user, undefined, { module: "PAYROLL", action: "edit" });
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(context)).toBe(true);
  });

  it("does not let 'view' access imply 'delete' access", () => {
    const user = { role: "Payroll Officer", permissions: [{ module: "PAYROLL", canView: true, canEdit: true, canDelete: false }] };
    const { reflector, context } = makeContext(user, undefined, { module: "PAYROLL", action: "delete" });
    const guard = new RolesGuard(reflector);
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
