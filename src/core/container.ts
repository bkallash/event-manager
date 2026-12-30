import { MongoAuditRepo } from "@/repositories/mongo/MongoAuditRepo";
import { MongoHealthRepo } from "@/repositories/mongo/MongoHealthRepo";
import { PrismaEventRepo } from "@/repositories/prisma/PrismaEventRepo";
import { PrismaHealthRepo } from "@/repositories/prisma/PrismaHealthRepo";
import { PrismaVenueRepo } from "@/repositories/prisma/PrismaVenueRepo";
import { EventService } from "@/services/EventService";
import { HealthService } from "@/services/HealthService";
import { VenueService } from "@/services/VenueService";

export const healthService = new HealthService(new PrismaHealthRepo(), new MongoHealthRepo());
export const venueService = new VenueService(new PrismaVenueRepo());
export const eventService = new EventService(new PrismaEventRepo(), new PrismaVenueRepo(), new MongoAuditRepo());
