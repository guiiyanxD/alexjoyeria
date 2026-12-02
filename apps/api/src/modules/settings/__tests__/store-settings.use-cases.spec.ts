import { UpdateStoreSettingsInput } from '@alex-joyeria/shared-schemas';
import { NotFoundDomainException } from '../../../common/domain/domain.exception';
import { StoreSettingsRepositoryPort } from '../application/ports/out/store-settings-repository.port';
import {
  GetOperationalSettingsUseCase,
  GetStoreSettingsUseCase,
  UpdateStoreSettingsUseCase,
} from '../application/use-cases/store-settings.use-cases';
import { StoreSettingsEntity } from '../domain/entities/store-settings.entity';

class InMemoryStoreSettingsRepository extends StoreSettingsRepositoryPort {
  entity: StoreSettingsEntity | null;

  constructor(initial: StoreSettingsEntity | null) {
    super();
    this.entity = initial;
  }

  async getSingleton(): Promise<StoreSettingsEntity | null> {
    return this.entity;
  }

  async updateSingleton(
    input: UpdateStoreSettingsInput,
  ): Promise<StoreSettingsEntity> {
    if (!this.entity) {
      throw new NotFoundDomainException(
        'Configuración de la tienda no inicializada',
        'STORE_SETTINGS_MISSING',
      );
    }
    const current = this.entity.toDto();
    this.entity = new StoreSettingsEntity({
      id: this.entity.id,
      storeName: input.storeName ?? current.storeName,
      currencyCode: input.currencyCode ?? current.currencyCode,
      currencySymbol: input.currencySymbol ?? current.currencySymbol,
      displayDecimals: input.displayDecimals ?? current.displayDecimals,
      defaultProfitAmount:
        input.defaultProfitAmount ?? current.defaultProfitAmount,
      lowStockThreshold: input.lowStockThreshold ?? current.lowStockThreshold,
      whatsappPhone:
        input.whatsappPhone !== undefined
          ? input.whatsappPhone
          : current.whatsappPhone,
      whatsappMessageTemplate:
        input.whatsappMessageTemplate !== undefined
          ? input.whatsappMessageTemplate
          : current.whatsappMessageTemplate,
      updatedAt: new Date('2026-11-25T12:00:00Z'),
    });
    return this.entity;
  }
}

function makeDefaultEntity(): StoreSettingsEntity {
  return new StoreSettingsEntity({
    id: '01936b8e-7c3a-7000-8000-000000000099',
    storeName: 'ALEX JOYERÍA',
    currencyCode: 'USD',
    currencySymbol: '$',
    displayDecimals: 0,
    defaultProfitAmount: 150,
    lowStockThreshold: 3,
    whatsappPhone: null,
    whatsappMessageTemplate: null,
    updatedAt: new Date('2026-11-25T08:00:00Z'),
  });
}

describe('StoreSettings Use Cases', () => {
  it('returns full and operational DTOs when singleton exists', async () => {
    const repo = new InMemoryStoreSettingsRepository(makeDefaultEntity());
    const getFull = new GetStoreSettingsUseCase(repo);
    const getOperational = new GetOperationalSettingsUseCase(repo);

    const full = await getFull.execute();
    const operational = await getOperational.execute();

    expect(full.id).toBe('01936b8e-7c3a-7000-8000-000000000099');
    expect(full.storeName).toBe('ALEX JOYERÍA');
    expect(operational).toEqual({
      storeName: 'ALEX JOYERÍA',
      currencyCode: 'USD',
      currencySymbol: '$',
      displayDecimals: 0,
      defaultProfitAmount: 150,
      lowStockThreshold: 3,
      whatsappPhone: null,
      whatsappMessageTemplate: null,
    });
  });

  it('throws NotFoundDomainException (STORE_SETTINGS_MISSING) when singleton is absent', async () => {
    const repo = new InMemoryStoreSettingsRepository(null);
    const getFull = new GetStoreSettingsUseCase(repo);
    const getOperational = new GetOperationalSettingsUseCase(repo);

    await expect(getFull.execute()).rejects.toThrow(NotFoundDomainException);
    await expect(getOperational.execute()).rejects.toMatchObject({
      code: 'STORE_SETTINGS_MISSING',
    });
  });

  it('applies partial updates independently without overwriting the other segment', async () => {
    const repo = new InMemoryStoreSettingsRepository(makeDefaultEntity());
    const updateUseCase = new UpdateStoreSettingsUseCase(repo);

    const afterFinance = await updateUseCase.execute({
      currencyCode: 'EUR',
      currencySymbol: '€',
      displayDecimals: 2,
      defaultProfitAmount: 210,
    });

    expect(afterFinance.currencyCode).toBe('EUR');
    expect(afterFinance.defaultProfitAmount).toBe(210);
    expect(afterFinance.storeName).toBe('ALEX JOYERÍA');
    expect(afterFinance.lowStockThreshold).toBe(3);

    const afterOps = await updateUseCase.execute({
      storeName: 'ALEX JOYERÍA CENTRO',
      lowStockThreshold: 5,
    });

    expect(afterOps.storeName).toBe('ALEX JOYERÍA CENTRO');
    expect(afterOps.lowStockThreshold).toBe(5);
    expect(afterOps.currencyCode).toBe('EUR');
    expect(afterOps.defaultProfitAmount).toBe(210);

    const afterWhatsapp = await updateUseCase.execute({
      whatsappPhone: '59171234567',
      whatsappMessageTemplate: 'Hola {storeName}, quiero reservar {sku}',
    });
    expect(afterWhatsapp.whatsappPhone).toBe('59171234567');
    expect(afterWhatsapp.whatsappMessageTemplate).toBe(
      'Hola {storeName}, quiero reservar {sku}',
    );
    expect(afterWhatsapp.storeName).toBe('ALEX JOYERÍA CENTRO');
    expect(afterWhatsapp.lowStockThreshold).toBe(5);

    const afterClearWhatsapp = await updateUseCase.execute({
      whatsappPhone: null,
      whatsappMessageTemplate: null,
    });
    expect(afterClearWhatsapp.whatsappPhone).toBeNull();
    expect(afterClearWhatsapp.whatsappMessageTemplate).toBeNull();
  });
});
