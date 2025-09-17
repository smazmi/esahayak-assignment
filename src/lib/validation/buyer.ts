import { z } from 'zod';

// Enum schemas
export const citySchema = z.enum([
  'Chandigarh',
  'Mohali', 
  'Zirakpur',
  'Panchkula',
  'Other'
]);

export const propertyTypeSchema = z.enum([
  'Apartment',
  'Villa',
  'Plot', 
  'Office',
  'Retail'
]);

export const bhkSchema = z.enum([
  '1',
  '2', 
  '3',
  '4',
  'Studio'
]);

export const purposeSchema = z.enum([
  'Buy',
  'Rent'
]);

export const timelineSchema = z.enum([
  '0-3m',
  '3-6m',
  '>6m',
  'Exploring'
]);

export const sourceSchema = z.enum([
  'Website',
  'Referral',
  'Walk-in',
  'Call',
  'Other'
]);

export const statusSchema = z.enum([
  'New',
  'Qualified',
  'Contacted',
  'Visited', 
  'Negotiation',
  'Converted',
  'Dropped'
]);

// Phone validation - 10-15 digits
const phoneRegex = /^\d{10,15}$/;

// Main buyer schema
export const buyerSchema = z.object({
  fullName: z.string()
    .min(2, 'Full name must be at least 2 characters')
    .max(80, 'Full name must be less than 80 characters')
    .trim(),
  email: z.string()
    .email('Invalid email format')
    .optional()
    .or(z.literal('')),
  phone: z.string()
    .regex(phoneRegex, 'Phone must be 10-15 digits')
    .transform((val) => val.replace(/\D/g, '')), // Remove non-digits
  city: citySchema,
  propertyType: propertyTypeSchema,
  bhk: bhkSchema.optional(),
  purpose: purposeSchema,
  budgetMin: z.coerce.number()
    .int('Budget must be a whole number')
    .positive('Budget must be positive')
    .optional(),
  budgetMax: z.coerce.number()
    .int('Budget must be a whole number')
    .positive('Budget must be positive')
    .optional(),
  timeline: timelineSchema,
  source: sourceSchema,
  status: statusSchema.default('New'),
  notes: z.string()
    .max(1000, 'Notes must be less than 1000 characters')
    .optional()
    .or(z.literal('')),
  tags: z.array(z.string()).default([]),
}).refine(
  (data) => {
    // BHK required for Apartment and Villa
    if (['Apartment', 'Villa'].includes(data.propertyType)) {
      return !!data.bhk;
    }
    return true;
  },
  {
    message: 'BHK is required for Apartment and Villa properties',
    path: ['bhk']
  }
).refine(
  (data) => {
    // Budget max >= budget min when both present
    if (data.budgetMin && data.budgetMax) {
      return data.budgetMax >= data.budgetMin;
    }
    return true;
  },
  {
    message: 'Maximum budget must be greater than or equal to minimum budget',
    path: ['budgetMax']
  }
);

// Create buyer schema (excludes id, timestamps, ownerId)
export const createBuyerSchema = buyerSchema;

// Update buyer schema (includes updatedAt for concurrency check)
export const updateBuyerSchema = z.object({
  id: z.string().uuid(),
  updatedAt: z.string().or(z.date()),
  fullName: z.string().min(2).max(80).trim().optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().regex(/^\d{10,15}$/).optional(),
  city: citySchema.optional(),
  propertyType: propertyTypeSchema.optional(),
  bhk: bhkSchema.optional(),
  purpose: purposeSchema.optional(),
  budgetMin: z.coerce.number().int().positive().optional(),
  budgetMax: z.coerce.number().int().positive().optional(),
  timeline: timelineSchema.optional(),
  source: sourceSchema.optional(),
  status: statusSchema.optional(),
  notes: z.string().max(1000).optional().or(z.literal('')),
  tags: z.array(z.string()).optional(),
}).refine(
  (data) => {
    if (data.propertyType && ['Apartment', 'Villa'].includes(data.propertyType)) {
      return !!data.bhk;
    }
    return true;
  },
  {
    message: 'BHK is required for Apartment and Villa properties',
    path: ['bhk']
  }
).refine(
  (data) => {
    if (data.budgetMin && data.budgetMax) {
      return data.budgetMax >= data.budgetMin;
    }
    return true;
  },
  {
    message: 'Maximum budget must be greater than or equal to minimum budget',
    path: ['budgetMax']
  }
);

// CSV import schema
export const csvBuyerSchema = z.object({
  fullName: z.string().min(2).max(80).trim(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().regex(phoneRegex),
  city: citySchema,
  propertyType: propertyTypeSchema,
  bhk: bhkSchema.optional().or(z.literal('')),
  purpose: purposeSchema,
  budgetMin: z.coerce.number().int().positive().optional().or(z.literal('')),
  budgetMax: z.coerce.number().int().positive().optional().or(z.literal('')),
  timeline: timelineSchema,
  source: sourceSchema,
  notes: z.string().max(1000).optional().or(z.literal('')),
  tags: z.string().optional().or(z.literal('')), // CSV tags as comma-separated string
  status: statusSchema.default('New'),
}).transform((data) => ({
  ...data,
  phone: data.phone.replace(/\D/g, ''),
  tags: data.tags ? data.tags.split(',').map(tag => tag.trim()).filter(Boolean) : [],
  email: data.email || undefined,
  notes: data.notes || undefined,
  budgetMin: data.budgetMin || undefined,
  budgetMax: data.budgetMax || undefined,
  bhk: data.bhk || undefined,
})).refine(
  (data) => {
    if (['Apartment', 'Villa'].includes(data.propertyType)) {
      return !!data.bhk;
    }
    return true;
  },
  {
    message: 'BHK is required for Apartment and Villa properties',
    path: ['bhk']
  }
).refine(
  (data) => {
    if (data.budgetMin && data.budgetMax) {
      return data.budgetMax >= data.budgetMin;
    }
    return true;
  },
  {
    message: 'Maximum budget must be greater than or equal to minimum budget',
    path: ['budgetMax']
  }
);

// Search and filter schemas
export const buyersFilterSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  search: z.string().optional(),
  city: citySchema.optional(),
  propertyType: propertyTypeSchema.optional(),
  status: statusSchema.optional(),
  timeline: timelineSchema.optional(),
});

// Type exports
export type BuyerFormData = z.infer<typeof buyerSchema>;
export type CreateBuyerData = z.infer<typeof createBuyerSchema>;
export type UpdateBuyerData = z.infer<typeof updateBuyerSchema>;
export type CsvBuyerData = z.infer<typeof csvBuyerSchema>;
export type BuyersFilter = z.infer<typeof buyersFilterSchema>;