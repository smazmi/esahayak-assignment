import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | undefined | null): string {
  if (!amount) return 'Not specified';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatBudgetRange(min?: number | null, max?: number | null): string {
  if (!min && !max) return 'Not specified';
  if (min && !max) return `₹${formatNumber(min)}+`;
  if (!min && max) return `Up to ₹${formatNumber(max)}`;
  return `₹${formatNumber(min!)} - ₹${formatNumber(max!)}`;
}

export function formatNumber(num: number): string {
  if (num >= 10000000) { // 1 crore
    return `${(num / 10000000).toFixed(1)} Cr`;
  } else if (num >= 100000) { // 1 lakh
    return `${(num / 100000).toFixed(1)} L`;
  } else if (num >= 1000) { // 1 thousand
    return `${(num / 1000).toFixed(1)} K`;
  }
  return num.toString();
}

export function debounce<T extends (...args: any[]) => void>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
}

export function formatPhoneNumber(phone: string): string {
  // Remove all non-digits
  const digits = phone.replace(/\D/g, '');
  
  // Format Indian mobile numbers (10 digits starting with 6,7,8,9)
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `+91-${digits.slice(0, 5)}-${digits.slice(5)}`;
  }
  
  // Return as-is for other formats
  return phone;
}

export function createSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-')     // Replace spaces with hyphens
    .replace(/--+/g, '-')     // Replace multiple hyphens with single
    .trim();
}

// Rate limiting utility
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function rateLimit(
  key: string, 
  limit: number = 10, 
  windowMs: number = 60000 // 1 minute
): { success: boolean; remaining: number } {
  const now = Date.now();
  const record = rateLimitMap.get(key);
  
  if (!record || now > record.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
    return { success: true, remaining: limit - 1 };
  }
  
  if (record.count >= limit) {
    return { success: false, remaining: 0 };
  }
  
  record.count++;
  return { success: true, remaining: limit - record.count };
}