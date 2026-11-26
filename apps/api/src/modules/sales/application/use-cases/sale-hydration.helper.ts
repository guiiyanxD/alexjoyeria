import { StaffLookupPort } from '../../../staff/application/ports/in/staff-lookup.port';
import { SaleEntity } from '../../domain/entities/sale.entity';

export async function hydrateSalesWithStaffNames(
  sales: SaleEntity[],
  staffLookup: StaffLookupPort,
): Promise<SaleEntity[]> {
  if (sales.length === 0) {
    return [];
  }

  const actorIds = Array.from(
    new Set(
      sales.flatMap((sale) =>
        sale.props.voidedById
          ? [sale.props.sellerId, sale.props.voidedById]
          : [sale.props.sellerId],
      ),
    ),
  );

  const namesMap =
    actorIds.length > 0
      ? await staffLookup.getNamesByIds(actorIds)
      : new Map<string, string>();

  return sales.map(
    (sale) =>
      new SaleEntity({
        ...sale.props,
        sellerName: namesMap.get(sale.props.sellerId) ?? sale.props.sellerName,
        voidedByName: sale.props.voidedById
          ? (namesMap.get(sale.props.voidedById) ?? sale.props.voidedByName)
          : null,
      }),
  );
}
