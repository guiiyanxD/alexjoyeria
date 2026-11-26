import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  CreateSaleInput,
  createSaleSchema,
  SaleDto,
  SaleQueryInput,
  saleQuerySchema,
  uuidSchema,
  VoidSaleInput,
  voidSaleSchema,
} from '@alex-joyeria/shared-schemas';
import {
  AuthenticatedUser,
  CurrentUser,
  Roles,
} from '../../../../common/infrastructure/http/auth-decorators';
import { PaginatedResult } from '../../../../common/infrastructure/http/response.interceptor';
import { ZodValidationPipe } from '../../../../common/infrastructure/http/zod-validation.pipe';
import {
  CreateSaleUseCasePort,
  GetSaleByIdUseCasePort,
  ListSalesUseCasePort,
  VoidSaleUseCasePort,
} from '../../application/ports/in/sales.use-cases.port';

@Controller('sales')
export class SalesController {
  constructor(
    private readonly createSaleUseCase: CreateSaleUseCasePort,
    private readonly listSalesUseCase: ListSalesUseCasePort,
    private readonly getSaleByIdUseCase: GetSaleByIdUseCasePort,
    private readonly voidSaleUseCase: VoidSaleUseCasePort,
  ) {}

  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(saleQuerySchema)) query: SaleQueryInput,
  ): Promise<PaginatedResult<SaleDto>> {
    const result = await this.listSalesUseCase.execute(
      user.id,
      user.role,
      query,
    );
    return new PaginatedResult(result.items, result.meta);
  }

  @Get(':id')
  async getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
  ): Promise<SaleDto> {
    return this.getSaleByIdUseCase.execute(user.id, user.role, id);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createSaleSchema)) input: CreateSaleInput,
  ): Promise<SaleDto> {
    return this.createSaleUseCase.execute(user.id, user.role, input);
  }

  @Roles('ADMIN')
  @Post(':id/void')
  @HttpCode(HttpStatus.OK)
  async voidSale(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Body(new ZodValidationPipe(voidSaleSchema)) input: VoidSaleInput,
  ): Promise<SaleDto> {
    return this.voidSaleUseCase.execute(user.id, id, input);
  }
}
