import { Injectable } from '@nestjs/common';
import { BulkPublishJewelsInput } from '@alex-joyeria/shared-schemas';
import { BulkPublishJewelsUseCasePort } from '../ports/in/inventory.use-cases.port';
import { InventoryRepositoryPort } from '../ports/out/inventory-repository.port';

@Injectable()
export class BulkPublishJewelsUseCase extends BulkPublishJewelsUseCasePort {
  constructor(private readonly inventoryRepo: InventoryRepositoryPort) {
    super();
  }

  async execute(
    input: BulkPublishJewelsInput,
  ): Promise<{ updatedCount: number }> {
    const count = await this.inventoryRepo.bulkUpdatePublicationStatus(
      input.ids,
      input.isPublished,
    );
    return { updatedCount: count };
  }
}
