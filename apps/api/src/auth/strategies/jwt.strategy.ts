import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { UsersService } from "../../users/users.service";

export interface JwtPayload {
  sub: string; // user id
  email: string;
  roleId: string;
  roleName: string;
  companyId: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, "jwt") {
  constructor(private usersService: UsersService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_ACCESS_SECRET!,
    });
  }

  async validate(payload: JwtPayload) {
    // Re-fetch so a role/permission change takes effect immediately, not just at next login.
    const user = await this.usersService.findById(payload.sub);
    // Same reasoning for deactivation: without this, a deactivated user's
    // already-issued access token keeps working until it naturally expires.
    if (!user.isActive) throw new UnauthorizedException("This account has been deactivated.");
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      companyId: user.companyId,
      role: user.role.name,
      permissions: user.role.permissions,
    };
  }
}
