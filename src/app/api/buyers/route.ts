import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getBuyers, createBuyer } from '@/lib/services/buyer.service';
import { buyersFilterSchema, createBuyerSchema } from '@/lib/validation/buyer';
import { rateLimit } from '@/lib/utils';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    
    // Helper function to filter out "ALL_" values
    const getFilterValue = (param: string | null) => {
      if (!param || param.startsWith('ALL_')) return undefined;
      return param;
    };
    
    const filters = {
      page: parseInt(searchParams.get('page') || '1'),
      search: searchParams.get('search') || undefined,
      city: getFilterValue(searchParams.get('city')),
      propertyType: getFilterValue(searchParams.get('propertyType')),
      status: getFilterValue(searchParams.get('status')),
      timeline: getFilterValue(searchParams.get('timeline')),
    };

    const validatedFilters = buyersFilterSchema.parse(filters);
    const result = await getBuyers(
      session.user.id, 
      validatedFilters,
      session.user.role
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error('GET /api/buyers error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch buyers' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Rate limiting
    const clientIP = request.headers.get('x-forwarded-for') || 'unknown';
    const rateLimitKey = `create-buyer:${session.user.id}:${clientIP}`;
    const { success } = rateLimit(rateLimitKey, 5, 60000); // 5 requests per minute

    if (!success) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const validatedData = createBuyerSchema.parse(body);

    const buyer = await createBuyer(validatedData, session.user.id);

    return NextResponse.json(buyer, { status: 201 });
  } catch (error) {
    console.error('POST /api/buyers error:', error);
    
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create buyer' },
      { status: 500 }
    );
  }
}