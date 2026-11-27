import { Controller, Get, Query } from '@nestjs/common';
import {
  PublicJewelShowcaseDto,
  PublicShowcaseQueryInput,
  publicShowcaseQuerySchema,
} from '@alex-joyeria/shared-schemas';
import { Public } from '../../../../common/infrastructure/http/auth-decorators';
import { PaginatedResult } from '../../../../common/infrastructure/http/response.interceptor';
import { ZodValidationPipe } from '../../../../common/infrastructure/http/zod-validation.pipe';
import { QueryPublicShowcaseUseCasePort } from '../../application/ports/in/inventory.use-cases.port';

@Public()
@Controller('public/showcase')
export class PublicShowcaseController {
  constructor(
    private readonly queryPublicShowcaseUseCase: QueryPublicShowcaseUseCasePort,
  ) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(publicShowcaseQuerySchema))
    query: PublicShowcaseQueryInput,
  ): Promise<PaginatedResult<PublicJewelShowcaseDto>> {
    const result = await this.queryPublicShowcaseUseCase.execute(query);
    return new PaginatedResult(result.items, result.meta);
  }
}
