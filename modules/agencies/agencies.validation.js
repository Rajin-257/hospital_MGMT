import { z } from 'zod';

export const agencyListSchema = z.object({
  q: z.string().trim().optional(),
  passport: z.string().trim().optional(),
  status: z
    .enum(['PENDING', 'FIT', 'UNFIT', 'FAILED_UP', 'NO_REPORT'])
    .optional()
    .or(z.literal('')),
  dateFrom: z.string().trim().optional(),
  dateTo: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(500).default(200),
});

export const createHospitalAgencySchema = z
  .object({
    name: z.string().trim().min(2).max(200),
    username: z.string().trim().min(3).max(64),
    password: z.string().min(8).max(128),
    confirmPassword: z.string().min(8).max(128),
    email: z.string().trim().email().optional().or(z.literal('')),
    mobile: z.string().trim().min(6).max(20).optional().or(z.literal('')),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Password confirmation does not match',
    path: ['confirmPassword'],
  });

export const listHospitalAgenciesSchema = z.object({
  name: z.string().trim().optional().or(z.literal('')),
  dateFrom: z.string().trim().optional().or(z.literal('')),
  dateTo: z.string().trim().optional().or(z.literal('')),
});
