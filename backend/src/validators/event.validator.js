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

export const updateEventSchema = z.object(eventFields).strict();

export const eventIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.number().int().positive().max(Number.MAX_SAFE_INTEGER));

const searchDate = z
  .string()
  .datetime({ offset: true })
  .transform((value) => new Date(value).toISOString());

const searchPrice = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER));

export const searchEventSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.string().trim().min(1).optional(),
    minPrice: searchPrice.optional(),
    maxPrice: searchPrice.optional(),
    fromDate: searchDate.optional(),
    toDate: searchDate.optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.minPrice === undefined || data.maxPrice === undefined || data.minPrice <= data.maxPrice,
    'Minimum price must not exceed maximum price',
  )
  .refine(
    (data) => !data.fromDate || !data.toDate || data.fromDate <= data.toDate,
    'Start date must not exceed end date',
  );
