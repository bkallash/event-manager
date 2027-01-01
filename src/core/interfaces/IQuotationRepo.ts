import type { BudgetInput, BudgetResult, QuotationListQuery } from "@/lib/schemas/budget";
import type { ListResult } from "@/lib/schemas/list";

export type NewQuotation = BudgetInput & BudgetResult & { organizerId: string; eventId?: string };

export type Quotation = Omit<NewQuotation, "eventId"> & {
  id: string;
  eventId: string | null;
  createdAt: Date;
  venueName: string;
  eventTitle: string | null;
  organizerName: string;
};

export interface IQuotationRepo {
  create(quotation: NewQuotation): Promise<Quotation>;
  list(query: QuotationListQuery, organizerId?: string): Promise<ListResult<Quotation>>;
  findById(id: string): Promise<Quotation | null>;
}
