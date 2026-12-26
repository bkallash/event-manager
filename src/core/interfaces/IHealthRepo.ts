export interface IHealthRepo {
  ping(): Promise<void>;
}
