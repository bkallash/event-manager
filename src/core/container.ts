import { MongoAuditRepo } from "@/repositories/mongo/MongoAuditRepo";
import { MongoHealthRepo } from "@/repositories/mongo/MongoHealthRepo";
import { MongoPreferencesRepo } from "@/repositories/mongo/MongoPreferencesRepo";
import { PrismaEventRepo } from "@/repositories/prisma/PrismaEventRepo";
import { PrismaHealthRepo } from "@/repositories/prisma/PrismaHealthRepo";
import { PrismaQuotationRepo } from "@/repositories/prisma/PrismaQuotationRepo";
import { PrismaUserRepo } from "@/repositories/prisma/PrismaUserRepo";
import { PrismaVenueRepo } from "@/repositories/prisma/PrismaVenueRepo";
import { AuditService } from "@/services/AuditService";
import { BudgetService } from "@/services/BudgetService";
import { EventService } from "@/services/EventService";
import { HealthService } from "@/services/HealthService";
import { PreferencesService } from "@/services/PreferencesService";
import { UserService } from "@/services/UserService";
import { VenueService } from "@/services/VenueService";

const audit = new MongoAuditRepo();
const users = new PrismaUserRepo();
const venues = new PrismaVenueRepo();
const events = new PrismaEventRepo();

export const healthService = new HealthService(new PrismaHealthRepo(), new MongoHealthRepo());
export const auditService = new AuditService(audit, users);
export const venueService = new VenueService(venues, audit);
export const preferencesService = new PreferencesService(new MongoPreferencesRepo(), audit);
export const userService = new UserService(users, audit);
export const eventService = new EventService(events, venues, audit);
export const budgetService = new BudgetService(venues, new PrismaQuotationRepo(), events, audit);
