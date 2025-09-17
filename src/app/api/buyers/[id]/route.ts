import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getBuyerById, updateBuyer, deleteBuyer, getBuyerHistory } from '@/lib/services/buyer.service';
import { updateBuyerSchema } from '@/lib/validation/buyer';
import { rateLimit } from '@/lib/utils';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const buyer = await getBuyerById(params.id, session.user.id, session.user.role);
    
    if (!buyer) {
      return NextResponse.json({ error: 'Buyer not found' }, { status: 404 });
    }

    // Get history for this buyer
    const history = await getBuyerHistory(params.id);

    return NextResponse.json({ buyer, history });
  } catch (error) {
    console.error('GET /api/buyers/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch buyer' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Rate limiting
    const clientIP = request.headers.get('x-forwarded-for') || 'unknown';
    const rateLimitKey = `update-buyer:${session.user.id}:${clientIP}`;
    const { success } = rateLimit(rateLimitKey, 10, 60000); // 10 requests per minute

    if (!success) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const validatedData = updateBuyerSchema.parse(body);

    const params = await context.params;
    const buyer = await updateBuyer(
      params.id,
      validatedData,
      session.user.id,
      session.user.role
    );

    return NextResponse.json(buyer);
  } catch (error) {
    console.error('PUT /api/buyers/[id] error:', error);

    if (error instanceof Error) {
      if (error.message.includes('Record has been modified')) {
        return NextResponse.json(
          { error: error.message },
          { status: 409 } // Conflict
        );
      }
      
      if (error.message.includes('not found') || error.message.includes('access denied')) {
        return NextResponse.json(
          { error: 'Buyer not found or access denied' },
          { status: 404 }
        );
      }

      if (error.name === 'ZodError') {
        return NextResponse.json(
          { error: 'Validation failed', details: error.message },
          { status: 400 }
        );
      }
    }

    return NextResponse.json(
      { error: 'Failed to update buyer' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Rate limiting
    const clientIP = request.headers.get('x-forwarded-for') || 'unknown';
    const rateLimitKey = `delete-buyer:${session.user.id}:${clientIP}`;
    const { success } = rateLimit(rateLimitKey, 5, 60000); // 5 requests per minute

    if (!success) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
    }

    const params = await context.params;
    await deleteBuyer(params.id, session.user.id, session.user.role);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/buyers/[id] error:', error);
    
    if (error instanceof Error && 
        (error.message.includes('not found') || error.message.includes('access denied'))) {
      return NextResponse.json(
        { error: 'Buyer not found or access denied' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to delete buyer' },
      { status: 500 }
    );
  }
}