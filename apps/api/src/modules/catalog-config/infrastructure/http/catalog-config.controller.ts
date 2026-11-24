import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  CategoryDto,
  CreateCategoryInput,
  createCategorySchema,
  CreateMaterialInput,
  createMaterialSchema,
  MaterialDto,
  UpdateCategoryInput,
  updateCategorySchema,
  UpdateMaterialInput,
  updateMaterialSchema,
  uuidSchema,
} from '@alex-joyeria/shared-schemas';
import { z } from 'zod';
import { Roles } from '../../../../common/infrastructure/http/auth-decorators';
import { ZodValidationPipe } from '../../../../common/infrastructure/http/zod-validation.pipe';
import { ManageCatalogUseCasePort } from '../../application/ports/in/catalog-config.use-cases.port';

const activeOnlyQuerySchema = z.enum(['true', 'false']).optional();

@Controller('catalog-config')
export class CatalogConfigController {
  constructor(private readonly manageCatalog: ManageCatalogUseCasePort) {}

  @Get('categories')
  async listCategories(
    @Query('activeOnly', new ZodValidationPipe(activeOnlyQuerySchema))
    activeOnly?: 'true' | 'false',
  ): Promise<CategoryDto[]> {
    return this.manageCatalog.list('category', activeOnly === 'true');
  }

  @Roles('ADMIN')
  @Post('categories')
  async createCategory(
    @Body(new ZodValidationPipe(createCategorySchema))
    input: CreateCategoryInput,
  ): Promise<CategoryDto> {
    return this.manageCatalog.create('category', input.name);
  }

  @Roles('ADMIN')
  @Patch('categories/:id')
  async updateCategory(
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Body(new ZodValidationPipe(updateCategorySchema))
    input: UpdateCategoryInput,
  ): Promise<CategoryDto> {
    return this.manageCatalog.update('category', id, input);
  }

  @Get('materials')
  async listMaterials(
    @Query('activeOnly', new ZodValidationPipe(activeOnlyQuerySchema))
    activeOnly?: 'true' | 'false',
  ): Promise<MaterialDto[]> {
    return this.manageCatalog.list('material', activeOnly === 'true');
  }

  @Roles('ADMIN')
  @Post('materials')
  async createMaterial(
    @Body(new ZodValidationPipe(createMaterialSchema))
    input: CreateMaterialInput,
  ): Promise<MaterialDto> {
    return this.manageCatalog.create('material', input.name);
  }

  @Roles('ADMIN')
  @Patch('materials/:id')
  async updateMaterial(
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Body(new ZodValidationPipe(updateMaterialSchema))
    input: UpdateMaterialInput,
  ): Promise<MaterialDto> {
    return this.manageCatalog.update('material', id, input);
  }
}
