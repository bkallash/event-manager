export interface IUserRepo {
  updateName(id: string, name: string): Promise<void>;
}
