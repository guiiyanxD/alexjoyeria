export interface BranchContext {
  branchId: string;
  code: string;
  name: string;
}

export abstract class BranchContextPort {
  abstract resolveDefaultBranch(): Promise<BranchContext>;
}
