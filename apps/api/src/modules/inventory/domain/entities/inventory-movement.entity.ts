export type MovementType =
  | 'INITIAL_LOAD'
  | 'RESTOCK'
  | 'ADJUSTMENT_IN'
  | 'ADJUSTMENT_OUT'
  | 'CORRECTION';

export interface InventoryMovementProps {
  id: string;
  branchId: string;
  jewelId: string;
  userId: string;
  type: MovementType;
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  reason: string | null;
  createdAt: Date;
}

export class InventoryMovementEntity {
  constructor(private readonly props: InventoryMovementProps) {}

  get id(): string {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  toDto(userFullName: string) {
    return {
      id: this.props.id,
      branchId: this.props.branchId,
      jewelId: this.props.jewelId,
      type: this.props.type,
      quantityDelta: this.props.quantityDelta,
      previousStock: this.props.previousStock,
      newStock: this.props.newStock,
      reason: this.props.reason,
      user: {
        id: this.props.userId,
        fullName: userFullName,
      },
      createdAt: this.props.createdAt.toISOString(),
    };
  }
}
