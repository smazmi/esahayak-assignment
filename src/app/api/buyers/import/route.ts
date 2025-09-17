import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { importBuyersFromCsv } from '@/lib/services/buyer.service';
import { csvBuyerSchema } from '@/lib/validation/buyer';
import Papa from 'papaparse';
import { rateLimit } from '@/lib/utils';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Rate limiting for imports
    const clientIP = request.headers.get('x-forwarded-for') || 'unknown';
    const rateLimitKey = `import-csv:${session.user.id}:${clientIP}`;
    const { success } = rateLimit(rateLimitKey, 2, 300000); // 2 imports per 5 minutes

    if (!success) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait before importing again.' },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 5MB.' },
        { status: 400 }
      );
    }

    // Check file type
    if (!file.name.endsWith('.csv')) {
      return NextResponse.json(
        { error: 'Invalid file type. Please upload a CSV file.' },
        { status: 400 }
      );
    }

    const csvText = await file.text();
    
    // Parse CSV
    const parseResult = Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header: string) => header.trim(),
    });

    if (parseResult.errors.length > 0) {
      return NextResponse.json(
        { 
          error: 'CSV parsing failed', 
          details: parseResult.errors.map(err => err.message) 
        },
        { status: 400 }
      );
    }

    // Limit to 200 rows
    if (parseResult.data.length > 200) {
      return NextResponse.json(
        { error: 'Too many rows. Maximum 200 rows allowed per import.' },
        { status: 400 }
      );
    }

    // Validate each row
    const validatedData = [];
    const validationErrors = [];

    for (let i = 0; i < parseResult.data.length; i++) {
      try {
        const rowData = csvBuyerSchema.parse(parseResult.data[i]);
        validatedData.push(rowData);
      } catch (error) {
        validationErrors.push({
          row: i + 1,
          error: error instanceof Error ? error.message : 'Validation error',
          data: parseResult.data[i],
        });
      }
    }

    // If there are validation errors, return them
    if (validationErrors.length > 0) {
      return NextResponse.json({
        error: 'Validation failed for some rows',
        validationErrors,
        validRows: validatedData.length,
        totalRows: parseResult.data.length,
      }, { status: 400 });
    }

    // Import valid data
    const importResult = await importBuyersFromCsv(validatedData, session.user.id);

    return NextResponse.json({
      success: true,
      imported: importResult.results.length,
      total: parseResult.data.length,
      results: importResult.results,
      errors: importResult.errors,
    });

  } catch (error) {
    console.error('POST /api/buyers/import error:', error);
    return NextResponse.json(
      { error: 'Failed to import CSV data' },
      { status: 500 }
    );
  }
}