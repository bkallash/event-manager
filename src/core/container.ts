import { MongoHealthRepo } from "@/repositories/mongo/MongoHealthRepo";
import { PrismaHealthRepo } from "@/repositories/prisma/PrismaHealthRepo";
import { HealthService } from "@/services/HealthService";

export const healthService = new HealthService(new PrismaHealthRepo(), new MongoHealthRepo());
