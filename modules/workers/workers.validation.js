import { z } from 'zod';

export const registerWorkerSchema = z.object({
  name: z.string().trim().min(2).max(200),
  passportNumber: z
    .string()
    .trim()
    .min(5)
    .max(20)
    .regex(/^[A-Za-z0-9]+$/, 'Passport must be alphanumeric'),
  agencyId: z.string().cuid(),
  entryDate: z
    .string()
    .trim()
    .refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid entry date' }),
});

export const searchWorkersSchema = z.object({
  q: z.string().trim().optional(),
  passport: z.string().trim().optional(),
  agencyId: z.string().cuid().optional().or(z.literal('')),
  status: z.enum(['FIT', 'UNFIT', 'FAILED_UP', 'NO_REPORT']).optional().or(z.literal('')),
  dateFrom: z.string().trim().optional(),
  dateTo: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(500).default(200),
});

export const updateAttendSchema = z.object({
  attend: z.enum(['PENDING', 'YES', 'NO']),
});
