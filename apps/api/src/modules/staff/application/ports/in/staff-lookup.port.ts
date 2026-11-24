export abstract class StaffLookupPort {
  abstract getNamesByIds(ids: string[]): Promise<Map<string, string>>;
}
