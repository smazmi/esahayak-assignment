import { db } from './index';
import { users, buyers } from './schema';
import { eq } from 'drizzle-orm';

async function seed() {
  console.log('Seeding database...');

  // Create demo user if doesn't exist
  const demoUser = await db.insert(users).values({
    email: 'demo@example.com',
    name: 'Demo User',
    role: 'admin'
  }).onConflictDoNothing().returning();

  let userId = demoUser[0]?.id;
  
  if (!userId) {
    // User already exists, get the ID
    const existingUser = await db.select().from(users).where(eq(users.email, 'demo@example.com')).limit(1);
    userId = existingUser[0]?.id;
  }

  if (!userId) {
    console.error('Failed to create or find demo user');
    return;
  }

  // Sample buyer data
  const sampleBuyers = [
    {
      fullName: 'Rajesh Kumar',
      email: 'rajesh.kumar@example.com',
      phone: '9876543210',
      city: 'Chandigarh' as const,
      propertyType: 'Apartment' as const,
      bhk: '3' as const,
      purpose: 'Buy' as const,
      budgetMin: 8000000,
      budgetMax: 12000000,
      timeline: '0-3m' as const,
      source: 'Website' as const,
      status: 'New' as const,
      notes: 'Looking for a 3BHK apartment in Sector 34-35. Prefers new construction.',
      tags: ['urgent', 'high-budget'],
      ownerId: userId,
    },
    {
      fullName: 'Priya Sharma',
      phone: '9876543211',
      city: 'Mohali' as const,
      propertyType: 'Villa' as const,
      bhk: '4' as const,
      purpose: 'Buy' as const,
      budgetMin: 15000000,
      budgetMax: 25000000,
      timeline: '3-6m' as const,
      source: 'Referral' as const,
      status: 'Qualified' as const,
      notes: 'Interested in independent villas with garden space.',
      tags: ['luxury', 'garden'],
      ownerId: userId,
    },
    {
      fullName: 'Amit Singh',
      email: 'amit.singh@example.com',
      phone: '9876543212',
      city: 'Zirakpur' as const,
      propertyType: 'Plot' as const,
      purpose: 'Buy' as const,
      budgetMin: 5000000,
      budgetMax: 8000000,
      timeline: '>6m' as const,
      source: 'Walk-in' as const,
      status: 'Contacted' as const,
      notes: 'Looking for residential plot for custom home construction.',
      tags: ['plot', 'construction'],
      ownerId: userId,
    },
    {
      fullName: 'Sunita Gupta',
      phone: '9876543213',
      city: 'Panchkula' as const,
      propertyType: 'Apartment' as const,
      bhk: '2' as const,
      purpose: 'Rent' as const,
      budgetMin: 25000,
      budgetMax: 35000,
      timeline: '0-3m' as const,
      source: 'Call' as const,
      status: 'Visited' as const,
      notes: 'Urgent requirement for 2BHK rental in good locality.',
      tags: ['rental', 'urgent'],
      ownerId: userId,
    },
    {
      fullName: 'Vikram Joshi',
      email: 'vikram.joshi@example.com',
      phone: '9876543214',
      city: 'Chandigarh' as const,
      propertyType: 'Office' as const,
      purpose: 'Rent' as const,
      budgetMin: 50000,
      budgetMax: 100000,
      timeline: 'Exploring' as const,
      source: 'Website' as const,
      status: 'Negotiation' as const,
      notes: 'Small IT company looking for office space.',
      tags: ['commercial', 'IT'],
      ownerId: userId,
    }
  ];

  try {
    await db.insert(buyers).values(sampleBuyers);
    console.log('Sample buyers created successfully!');
  } catch (error) {
    console.log('Buyers might already exist, skipping...');
  }

  console.log('Seeding completed!');
  process.exit(0);
}

seed().catch((error) => {
  console.error('Seeding failed:', error);
  process.exit(1);
});