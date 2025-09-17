import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { exportBuyersToCSV } from '@/lib/services/buyer.service';
import { buyersFilterSchema } from '@/lib/validation/buyer';
import Papa from 'papaparse';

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
      page: 1, // Export all, not paginated
      search: searchParams.get('search') || undefined,
      city: getFilterValue(searchParams.get('city')),
      propertyType: getFilterValue(searchParams.get('propertyType')),
      status: getFilterValue(searchParams.get('status')),
      timeline: getFilterValue(searchParams.get('timeline')),
    };

    const validatedFilters = buyersFilterSchema.parse(filters);
    
    const csvData = await exportBuyersToCSV(
      session.user.id,
      validatedFilters,
      session.user.role
    );

    // Convert to CSV string
    const csvString = Papa.unparse(csvData, {
      header: true,
    });

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `buyers_export_${timestamp}.csv`;

    return new NextResponse(csvString, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });

  } catch (error) {
    console.error('GET /api/buyers/export error:', error);
    return NextResponse.json(
      { error: 'Failed to export CSV data' },
      { status: 500 }
    );
  }
}