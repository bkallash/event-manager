export interface IUserRepo {
  namesByIds(ids: string[]): Promise<Map<string, string>>;
}
