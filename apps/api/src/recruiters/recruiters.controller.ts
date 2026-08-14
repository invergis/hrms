import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { RecruitersService } from "./recruiters.service";
import { CurrentUser } from "../auth/decorators/current-user.decorator";

type AuthedUser = { companyId: string };

@ApiTags("recruiters")
@Controller("recruiters")
export class RecruitersController {
  constructor(private recruiters: RecruitersService) {}

  /** Deliberately not permission-gated beyond authentication: every module
   *  that assigns work needs this list, and it exposes only names and roles. */
  @Get()
  list(@CurrentUser() user: AuthedUser) {
    return this.recruiters.list(user.companyId);
  }
}
