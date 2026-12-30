export interface IUserRepo {
  updateName(id: string, name: string): Promise<void>;
  namesByIds(ids: string[]): Promise<Map<string, string>>;
}
