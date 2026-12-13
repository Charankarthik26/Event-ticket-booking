import { z } from 'zod';

const eventFields = {
  eventCode: z.string().trim().min(1).max(50).toUpperCase(),
  name: z.string().trim().min(1).max(200),
  venue: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(100),

  eventDatetime: z
    .string()
    .datetime({ offset: true })
    .refine((value) => Date.parse(value) > Date.now(), 'Event must be in the future')
    .transform((value) => new Date(value).toISOString()),

  ticketPrice: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
};

export const createEventSchema = z
  .object({
    ...eventFields,
    availableSeats: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  })
  .strict();
