import { db } from '@/lib/db';
import { buyers, buyerHistory, users } from '@/lib/db/schema';
import type { 
  CreateBuyerData, 
  UpdateBuyerData,
  BuyersFilter,
  CsvBuyerData 
} from '@/lib/validation/buyer';
import { eq, desc, ilike, and, or, count, sql } from 'drizzle-orm';

export async function getBuyers(
  userId: string, 
  filters: BuyersFilter,
  userRole?: string
) {
  const pageSize = 10;
  const offset = (filters.page - 1) * pageSize;

  // Build WHERE conditions
  const conditions = [];
  
  // Only admin can see all buyers, others see their own
  if (userRole !== 'admin') {
    conditions.push(eq(buyers.ownerId, userId));
  }

  if (filters.search) {
    conditions.push(
      or(
        ilike(buyers.fullName, `%${filters.search}%`),
        ilike(buyers.phone, `%${filters.search}%`),
        ilike(buyers.email, `%${filters.search}%`)
      )
    );
  }

  if (filters.city) {
    conditions.push(eq(buyers.city, filters.city));
  }

  if (filters.propertyType) {
    conditions.push(eq(buyers.propertyType, filters.propertyType));
  }

  if (filters.status) {
    conditions.push(eq(buyers.status, filters.status));
  }

  if (filters.timeline) {
    conditions.push(eq(buyers.timeline, filters.timeline));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Get total count
  const [totalResult] = await db
    .select({ count: count() })
    .from(buyers)
    .where(whereClause);

  // Get paginated results
  const results = await db
    .select({
      id: buyers.id,
      fullName: buyers.fullName,
      email: buyers.email,
      phone: buyers.phone,
      city: buyers.city,
      propertyType: buyers.propertyType,
      bhk: buyers.bhk,
      purpose: buyers.purpose,
      budgetMin: buyers.budgetMin,
      budgetMax: buyers.budgetMax,
      timeline: buyers.timeline,
      source: buyers.source,
      status: buyers.status,
      notes: buyers.notes,
      tags: buyers.tags,
      ownerId: buyers.ownerId,
      createdAt: buyers.createdAt,
      updatedAt: buyers.updatedAt,
      ownerName: users.name,
    })
    .from(buyers)
    .leftJoin(users, eq(buyers.ownerId, users.id))
    .where(whereClause)
    .orderBy(desc(buyers.updatedAt))
    .limit(pageSize)
    .offset(offset);

  return {
    buyers: results,
    total: totalResult.count,
    totalPages: Math.ceil(totalResult.count / pageSize),
    currentPage: filters.page,
  };
}

export async function getBuyerById(id: string, userId: string, userRole?: string) {
  const conditions = [eq(buyers.id, id)];
  
  if (userRole !== 'admin') {
    conditions.push(eq(buyers.ownerId, userId));
  }

  const [buyer] = await db
    .select()
    .from(buyers)
    .where(and(...conditions));

  return buyer || null;
}

export async function createBuyer(data: CreateBuyerData, userId: string) {
  const [newBuyer] = await db
    .insert(buyers)
    .values({
      ...data,
      ownerId: userId,
      status: data.status || 'New',
      tags: data.tags || [],
    })
    .returning();

  // Create history entry
  await db.insert(buyerHistory).values({
    buyerId: newBuyer.id,
    changedBy: userId,
    diff: { action: 'created', ...data },
  });

  return newBuyer;
}

export async function updateBuyer(
  id: string,
  data: Partial<UpdateBuyerData>,
  userId: string,
  userRole?: string
) {
  // Get current buyer for concurrency check and permission
  const currentBuyer = await getBuyerById(id, userId, userRole);
  if (!currentBuyer) {
    throw new Error('Buyer not found or access denied');
  }

  // Concurrency check
  if (data.updatedAt && currentBuyer.updatedAt.getTime() !== new Date(data.updatedAt).getTime()) {
    throw new Error('Record has been modified by another user. Please refresh and try again.');
  }

  // Remove updatedAt from update data
  const { updatedAt, ...updateData } = data;

  const [updatedBuyer] = await db
    .update(buyers)
    .set({
      ...updateData,
      updatedAt: new Date(),
    })
    .where(eq(buyers.id, id))
    .returning();

  // Create history entry with diff
  const diff: Record<string, any> = { action: 'updated' };
  Object.keys(updateData).forEach((key) => {
    const oldValue = currentBuyer[key as keyof typeof currentBuyer];
    const newValue = updateData[key as keyof typeof updateData];
    if (oldValue !== newValue) {
      diff[key] = { from: oldValue, to: newValue };
    }
  });

  if (Object.keys(diff).length > 1) { // More than just 'action'
    await db.insert(buyerHistory).values({
      buyerId: id,
      changedBy: userId,
      diff,
    });
  }

  return updatedBuyer;
}

export async function deleteBuyer(id: string, userId: string, userRole?: string) {
  const buyer = await getBuyerById(id, userId, userRole);
  if (!buyer) {
    throw new Error('Buyer not found or access denied');
  }

  await db.delete(buyers).where(eq(buyers.id, id));
  
  // History will be automatically deleted due to cascade
  return { success: true };
}

export async function getBuyerHistory(buyerId: string, limit = 5) {
  return await db
    .select({
      id: buyerHistory.id,
      changedAt: buyerHistory.changedAt,
      diff: buyerHistory.diff,
      changedByName: users.name,
      changedByEmail: users.email,
    })
    .from(buyerHistory)
    .leftJoin(users, eq(buyerHistory.changedBy, users.id))
    .where(eq(buyerHistory.buyerId, buyerId))
    .orderBy(desc(buyerHistory.changedAt))
    .limit(limit);
}

export async function importBuyersFromCsv(
  csvData: CsvBuyerData[],
  userId: string
) {
  const results = [];
  const errors = [];

  for (let i = 0; i < csvData.length; i++) {
    try {
      const buyer = await createBuyer(csvData[i], userId);
      results.push({ row: i + 1, success: true, buyer });
    } catch (error) {
      errors.push({
        row: i + 1,
        error: error instanceof Error ? error.message : 'Unknown error',
        data: csvData[i],
      });
    }
  }

  return { results, errors };
}

export async function exportBuyersToCSV(
  userId: string,
  filters: BuyersFilter,
  userRole?: string
) {
  // Get all buyers matching filters (no pagination for export)
  const modifiedFilters = { ...filters, page: 1 };
  const pageSize = 10000; // Large number to get all

  const conditions = [];
  
  if (userRole !== 'admin') {
    conditions.push(eq(buyers.ownerId, userId));
  }

  if (filters.search) {
    conditions.push(
      or(
        ilike(buyers.fullName, `%${filters.search}%`),
        ilike(buyers.phone, `%${filters.search}%`),
        ilike(buyers.email, `%${filters.search}%`)
      )
    );
  }

  if (filters.city) conditions.push(eq(buyers.city, filters.city));
  if (filters.propertyType) conditions.push(eq(buyers.propertyType, filters.propertyType));
  if (filters.status) conditions.push(eq(buyers.status, filters.status));
  if (filters.timeline) conditions.push(eq(buyers.timeline, filters.timeline));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const allBuyers = await db
    .select()
    .from(buyers)
    .where(whereClause)
    .orderBy(desc(buyers.updatedAt))
    .limit(pageSize);

  return allBuyers.map((buyer) => ({
    fullName: buyer.fullName,
    email: buyer.email || '',
    phone: buyer.phone,
    city: buyer.city,
    propertyType: buyer.propertyType,
    bhk: buyer.bhk || '',
    purpose: buyer.purpose,
    budgetMin: buyer.budgetMin || '',
    budgetMax: buyer.budgetMax || '',
    timeline: buyer.timeline,
    source: buyer.source,
    notes: buyer.notes || '',
    tags: Array.isArray(buyer.tags) ? buyer.tags.join(', ') : '',
    status: buyer.status,
  }));
}