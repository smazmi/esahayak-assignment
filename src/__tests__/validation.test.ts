import { describe, it, expect } from '@jest/globals';
import { 
  buyerSchema, 
  csvBuyerSchema, 
  createBuyerSchema 
} from '@/lib/validation/buyer';
import { formatBudgetRange, formatPhoneNumber, rateLimit } from '@/lib/utils';

describe('Buyer Validation', () => {
  describe('buyerSchema', () => {
    it('should validate a complete buyer object', () => {
      const validBuyer = {
        fullName: 'John Doe',
        email: 'john@example.com',
        phone: '9876543210',
        city: 'Chandigarh' as const,
        propertyType: 'Apartment' as const,
        bhk: '3' as const,
        purpose: 'Buy' as const,
        budgetMin: 5000000,
        budgetMax: 8000000,
        timeline: '0-3m' as const,
        source: 'Website' as const,
        status: 'New' as const,
        notes: 'Looking for a nice apartment',
        tags: ['urgent', 'verified']
      };

      const result = buyerSchema.safeParse(validBuyer);
      expect(result.success).toBe(true);
    });

    it('should require BHK for apartments', () => {
      const buyerWithoutBHK = {
        fullName: 'John Doe',
        phone: '9876543210',
        city: 'Chandigarh' as const,
        propertyType: 'Apartment' as const,
        purpose: 'Buy' as const,
        timeline: '0-3m' as const,
        source: 'Website' as const,
      };

      const result = buyerSchema.safeParse(buyerWithoutBHK);
      expect(result.success).toBe(false);
    });

    it('should validate budget constraints', () => {
      const invalidBuyer = {
        fullName: 'John Doe',
        phone: '9876543210',
        city: 'Chandigarh' as const,
        propertyType: 'Plot' as const,
        purpose: 'Buy' as const,
        budgetMin: 10000000,
        budgetMax: 5000000, // Max < Min
        timeline: '0-3m' as const,
        source: 'Website' as const,
      };

      const result = buyerSchema.safeParse(invalidBuyer);
      expect(result.success).toBe(false);
    });

    it('should validate phone number format', () => {
      const invalidPhone = {
        fullName: 'John Doe',
        phone: '123', // Too short
        city: 'Chandigarh' as const,
        propertyType: 'Plot' as const,
        purpose: 'Buy' as const,
        timeline: '0-3m' as const,
        source: 'Website' as const,
      };

      const result = buyerSchema.safeParse(invalidPhone);
      expect(result.success).toBe(false);
    });
  });

  describe('csvBuyerSchema', () => {
    it('should parse CSV data correctly', () => {
      const csvData = {
        fullName: 'John Doe',
        email: 'john@example.com',
        phone: '9876543210',
        city: 'Chandigarh',
        propertyType: 'Apartment',
        bhk: '3',
        purpose: 'Buy',
        budgetMin: '5000000',
        budgetMax: '8000000',
        timeline: '0-3m',
        source: 'Website',
        notes: 'Looking for apartment',
        tags: 'urgent,verified',
        status: 'New'
      };

      const result = csvBuyerSchema.safeParse(csvData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.tags).toEqual(['urgent', 'verified']);
        expect(result.data.budgetMin).toBe(5000000);
      }
    });
  });
});

describe('Utility Functions', () => {
  describe('formatBudgetRange', () => {
    it('should format budget range correctly', () => {
      expect(formatBudgetRange(5000000, 8000000)).toContain('50.0 L');
      expect(formatBudgetRange(10000000, 20000000)).toContain('1.0 Cr');
      expect(formatBudgetRange(5000000, null)).toContain('50.0 L+');
      expect(formatBudgetRange(null, null)).toBe('Not specified');
    });
  });

  describe('formatPhoneNumber', () => {
    it('should format Indian phone numbers', () => {
      expect(formatPhoneNumber('9876543210')).toBe('+91-98765-43210');
      expect(formatPhoneNumber('8765432109')).toBe('+91-87654-32109');
    });

    it('should handle invalid phone numbers', () => {
      expect(formatPhoneNumber('123456')).toBe('123456');
    });
  });

  describe('rateLimit', () => {
    it('should allow requests within limit', () => {
      const key = 'test-key-1';
      const result = rateLimit(key, 5, 60000);
      expect(result.success).toBe(true);
      expect(result.remaining).toBe(4);
    });

    it('should block requests exceeding limit', () => {
      const key = 'test-key-2';
      
      // Make 5 requests (the limit)
      for (let i = 0; i < 5; i++) {
        rateLimit(key, 5, 60000);
      }
      
      // 6th request should be blocked
      const result = rateLimit(key, 5, 60000);
      expect(result.success).toBe(false);
      expect(result.remaining).toBe(0);
    });
  });
});