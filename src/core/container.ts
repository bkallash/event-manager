import { MongoAuditRepo } from "@/repositories/mongo/MongoAuditRepo";
import { MongoHealthRepo } from "@/repositories/mongo/MongoHealthRepo";
import { MongoPreferencesRepo } from "@/repositories/mongo/MongoPreferencesRepo";
import { PrismaHealthRepo } from "@/repositories/prisma/PrismaHealthRepo";
import { PrismaVenueRepo } from "@/repositories/prisma/PrismaVenueRepo";
import { HealthService } from "@/services/HealthService";
import { PreferencesService } from "@/services/PreferencesService";
import { VenueService } from "@/services/VenueService";

export const healthService = new HealthService(new PrismaHealthRepo(), new MongoHealthRepo());
export const venueService = new VenueService(new PrismaVenueRepo());
export const preferencesService = new PreferencesService(new MongoPreferencesRepo(), new MongoAuditRepo());
