import { MongoAuditRepo } from "@/repositories/mongo/MongoAuditRepo";
import { MongoHealthRepo } from "@/repositories/mongo/MongoHealthRepo";
import { PrismaHealthRepo } from "@/repositories/prisma/PrismaHealthRepo";
import { PrismaVenueRepo } from "@/repositories/prisma/PrismaVenueRepo";
import { HealthService } from "@/services/HealthService";
import { VenueService } from "@/services/VenueService";

const audit = new MongoAuditRepo();

export const healthService = new HealthService(new PrismaHealthRepo(), new MongoHealthRepo());
export const venueService = new VenueService(new PrismaVenueRepo(), audit);
