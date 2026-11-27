import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  AdjustStockInput,
  adjustStockSchema,
  adminUpdateJewelSchema,
  BulkPublishJewelsInput,
  bulkPublishJewelsSchema,
  CreateJewelInput,
  createJewelSchema,
  InventoryMovementDto,
  JewelDto,
  JewelQueryInput,
  jewelQuerySchema,
  MAX_JEWEL_IMAGE_BYTES,
  sellerUpdateJewelSchema,
  uuidSchema,
} from '@alex-joyeria/shared-schemas';
import { z } from 'zod';
import { memoryStorage } from 'multer';
import {
  ForbiddenDomainException,
  ValidationDomainException,
} from '../../../../common/domain/domain.exception';
import {
  AuthenticatedUser,
  CurrentUser,
  Roles,
} from '../../../../common/infrastructure/http/auth-decorators';
import { PaginatedResult } from '../../../../common/infrastructure/http/response.interceptor';
import { ZodValidationPipe } from '../../../../common/infrastructure/http/zod-validation.pipe';
import {
  AdjustStockResult,
  AdjustStockUseCasePort,
  BulkPublishJewelsUseCasePort,
  CreateJewelUseCasePort,
  GetJewelByIdUseCasePort,
  ListJewelMovementsUseCasePort,
  ListJewelsUseCasePort,
  SoftDeleteJewelUseCasePort,
  UpdateJewelUseCasePort,
  UploadJewelImageUseCasePort,
} from '../../application/ports/in/inventory.use-cases.port';

const SELLER_FORBIDDEN_FIELDS = [
  'arrivalPrice',
  'salePrice',
  'profit',
  'sku',
  'minStockAlert',
];

@Controller('jewels')
export class InventoryController {
  constructor(
    private readonly listJewelsUseCase: ListJewelsUseCasePort,
    private readonly getJewelByIdUseCase: GetJewelByIdUseCasePort,
    private readonly createJewelUseCase: CreateJewelUseCasePort,
    private readonly updateJewelUseCase: UpdateJewelUseCasePort,
    private readonly uploadJewelImageUseCase: UploadJewelImageUseCasePort,
    private readonly adjustStockUseCase: AdjustStockUseCasePort,
    private readonly listJewelMovementsUseCase: ListJewelMovementsUseCasePort,
    private readonly softDeleteJewelUseCase: SoftDeleteJewelUseCasePort,
    private readonly bulkPublishJewelsUseCase: BulkPublishJewelsUseCasePort,
  ) {}

  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(jewelQuerySchema)) query: JewelQueryInput,
  ): Promise<PaginatedResult<JewelDto>> {
    const result = await this.listJewelsUseCase.execute(user.role, query);
    return new PaginatedResult(result.items, result.meta);
  }

  @Get(':id')
  async getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
  ): Promise<JewelDto> {
    return this.getJewelByIdUseCase.execute(user.role, id);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createJewelSchema)) input: CreateJewelInput,
  ): Promise<JewelDto> {
    return this.createJewelUseCase.execute(user.id, user.role, input);
  }

  @Patch('bulk-publish')
  async bulkPublish(
    @Body(new ZodValidationPipe(bulkPublishJewelsSchema))
    input: BulkPublishJewelsInput,
  ): Promise<{ updatedCount: number }> {
    return this.bulkPublishJewelsUseCase.execute(input);
  }

  @Patch(':id/publish')
  async togglePublish(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Body(
      new ZodValidationPipe(
        z.object({ isPublished: z.boolean() }).strict(),
      ),
    )
    body: { isPublished: boolean },
  ): Promise<JewelDto> {
    return this.updateJewelUseCase.execute(user.role, id, {
      isPublished: body.isPublished,
    });
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Body() rawBody: unknown,
  ): Promise<JewelDto> {
    if (user.role === 'SELLER') {
      if (typeof rawBody === 'object' && rawBody !== null) {
        const keys = Object.keys(rawBody);
        const forbidden = keys.find((k) =>
          SELLER_FORBIDDEN_FIELDS.includes(k),
        );
        if (forbidden) {
          throw new ForbiddenDomainException(
            'No tienes permisos para modificar precios, SKU ni alertas',
          );
        }
      }
      const sellerInput = new ZodValidationPipe(
        sellerUpdateJewelSchema,
      ).transform(rawBody, { type: 'body' });
      return this.updateJewelUseCase.execute(user.role, id, sellerInput);
    }

    const adminInput = new ZodValidationPipe(adminUpdateJewelSchema).transform(
      rawBody,
      { type: 'body' },
    );
    return this.updateJewelUseCase.execute(user.role, id, adminInput);
  }

  @Post(':id/image')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_JEWEL_IMAGE_BYTES },
    }),
  )
  async uploadImage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<JewelDto> {
    if (!file || !file.buffer) {
      throw new ValidationDomainException('Debes adjuntar un archivo de imagen');
    }
    return this.uploadJewelImageUseCase.execute(user.role, id, file.buffer);
  }

  @Post(':id/stock-movements')
  async adjustStock(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Body(new ZodValidationPipe(adjustStockSchema)) input: AdjustStockInput,
  ): Promise<AdjustStockResult> {
    return this.adjustStockUseCase.execute(user.id, user.role, id, input);
  }

  @Get(':id/movements')
  async listMovements(
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
  ): Promise<InventoryMovementDto[]> {
    return this.listJewelMovementsUseCase.execute(id);
  }

  @Roles('ADMIN')
  @Delete(':id')
  async softDelete(
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
  ): Promise<{ deleted: true }> {
    return this.softDeleteJewelUseCase.execute(id);
  }
}
