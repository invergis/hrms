import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { PartnersService } from "./partners.service";
import { UpsertVendorDto, UpsertClientDto, UpsertRequirementDto } from "./dto/partners.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("bench-sales")
@Controller("bench-sales")
export class PartnersController {
  constructor(private partners: PartnersService) {}

  // ---- Vendors ----
  @Get("vendors")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  listVendors(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("status") status?: string,
    @Query("isPrimeVendor") isPrimeVendor?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.partners.listVendors(user.companyId, {
      search, status,
      isPrimeVendor: isPrimeVendor === undefined ? undefined : isPrimeVendor === "true",
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Post("vendors")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  createVendor(@CurrentUser() user: AuthedUser, @Body() dto: UpsertVendorDto) {
    return this.partners.createVendor(user.companyId, user.id, dto);
  }

  @Put("vendors/:id")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  updateVendor(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertVendorDto) {
    return this.partners.updateVendor(user.companyId, user.id, id, dto);
  }

  @Delete("vendors/:id")
  @RequirePermission(AppModule.BENCH_SALES, "delete")
  deleteVendor(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.partners.deleteVendor(user.companyId, user.id, id);
  }

  // ---- Clients ----
  @Get("clients")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  listClients(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.partners.listClients(user.companyId, {
      search, status,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Post("clients")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  createClient(@CurrentUser() user: AuthedUser, @Body() dto: UpsertClientDto) {
    return this.partners.createClient(user.companyId, user.id, dto);
  }

  @Put("clients/:id")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  updateClient(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertClientDto) {
    return this.partners.updateClient(user.companyId, user.id, id, dto);
  }

  @Delete("clients/:id")
  @RequirePermission(AppModule.BENCH_SALES, "delete")
  deleteClient(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.partners.deleteClient(user.companyId, user.id, id);
  }

  // ---- Requirements ----
  @Get("requirements")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  listRequirements(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("status") status?: string,
    @Query("clientId") clientId?: string,
    @Query("vendorId") vendorId?: string,
    @Query("technology") technology?: string,
    @Query("recruiterId") recruiterId?: string,
    @Query("priority") priority?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.partners.listRequirements(user.companyId, {
      search, status, clientId, vendorId, technology, recruiterId, priority,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get("requirements/facets")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  requirementFacets(@CurrentUser() user: AuthedUser) {
    return this.partners.requirementFacets(user.companyId);
  }

  @Post("requirements")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  createRequirement(@CurrentUser() user: AuthedUser, @Body() dto: UpsertRequirementDto) {
    return this.partners.createRequirement(user.companyId, user.id, dto);
  }

  @Put("requirements/:id")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  updateRequirement(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertRequirementDto) {
    return this.partners.updateRequirement(user.companyId, user.id, id, dto);
  }

  @Delete("requirements/:id")
  @RequirePermission(AppModule.BENCH_SALES, "delete")
  deleteRequirement(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.partners.deleteRequirement(user.companyId, user.id, id);
  }
}
