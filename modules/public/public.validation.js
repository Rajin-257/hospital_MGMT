import { z } from 'zod';

export const searchSchema = z.object({
  passportNumber: z
    .string()
    .trim()
    .min(5)
    .max(20)
    .regex(/^[A-Za-z0-9]+$/, 'Passport must be alphanumeric'),
});

export const verifySchema = z.object({
  passportNumber: z
    .string()
    .trim()
    .min(5)
    .max(20)
    .regex(/^[A-Za-z0-9]+$/, 'Passport must be alphanumeric'),
  workerName: z.string().trim().min(2).max(200),
});
