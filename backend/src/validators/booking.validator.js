import { z } from 'zod';

const positiveInteger = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);

export const bookingSchema = z
  .object({
    tickets: positiveInteger,
  })
  .strict();

export const addSeatsSchema = z
  .object({
    seats: positiveInteger,
  })
  .strict();

export const bookingIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(positiveInteger);
