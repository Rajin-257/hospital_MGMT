import { z } from 'zod';

export const createHospitalSchema = z
  .object({
    username: z.string().trim().min(3).max(64),
    password: z.string().min(8).max(128),
    confirmPassword: z.string().min(8).max(128),
    email: z.string().trim().email(),
    mobile: z.string().trim().min(6).max(20),
    hospitalName: z.string().trim().min(2).max(200),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Password confirmation does not match',
    path: ['confirmPassword'],
  });

export const createAgencySchema = z
  .object({
    name: z.string().trim().min(2).max(200),
    username: z.string().trim().min(3).max(64),
    password: z.string().min(8).max(128),
    confirmPassword: z.string().min(8).max(128),
    email: z.string().trim().email().optional().or(z.literal('')),
    mobile: z.string().trim().min(6).max(20).optional().or(z.literal('')),
    hospitalId: z.string().cuid().optional().or(z.literal('')),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Password confirmation does not match',
    path: ['confirmPassword'],
  });
