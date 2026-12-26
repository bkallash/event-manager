import type { IHealthRepo } from "@/core/interfaces/IHealthRepo";

export class HealthService {
  constructor(
    private readonly sql: IHealthRepo,
    private readonly mongo: IHealthRepo,
  ) {}

  async check() {
    await Promise.all([this.sql.ping(), this.mongo.ping()]);
    return { postgres: "ok", mongodb: "ok" };
  }
}
