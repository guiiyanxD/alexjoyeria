import { Module } from '@nestjs/common';
import { InventoryModule } from '../inventory/inventory.module';
import { StaffModule } from '../staff/staff.module';
import {
  CreateSaleUseCasePort,
  GetSaleByIdUseCasePort,
  ListSalesUseCasePort,
  VoidSaleUseCasePort,
} from './application/ports/in/sales.use-cases.port';
import { SalesRepositoryPort } from './application/ports/out/sales-repository.port';
import { CreateSaleUseCase } from './application/use-cases/create-sale.use-case';
import {
  GetSaleByIdUseCase,
  ListSalesUseCase,
} from './application/use-cases/query-sales.use-case';
import { VoidSaleUseCase } from './application/use-cases/void-sale.use-case';
import { SalesController } from './infrastructure/http/sales.controller';
import { DrizzleSalesRepository } from './infrastructure/persistence/drizzle-sales.repository';

@Module({
  imports: [InventoryModule, StaffModule],
  controllers: [SalesController],
  providers: [
    {
      provide: SalesRepositoryPort,
      useClass: DrizzleSalesRepository,
    },
    {
      provide: CreateSaleUseCasePort,
      useClass: CreateSaleUseCase,
    },
    {
      provide: ListSalesUseCasePort,
      useClass: ListSalesUseCase,
    },
    {
      provide: GetSaleByIdUseCasePort,
      useClass: GetSaleByIdUseCase,
    },
    {
      provide: VoidSaleUseCasePort,
      useClass: VoidSaleUseCase,
    },
  ],
})
export class SalesModule {}
