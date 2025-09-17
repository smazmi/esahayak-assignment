'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { ArrowLeft, Upload, Download, CheckCircle, XCircle } from 'lucide-react'
import Link from 'next/link'
import AuthGuard from '@/components/auth-guard'

interface ImportResult {
  success: boolean
  imported: number
  total: number
  validationErrors?: Array<{
    row: number
    error: string
    data: any
  }>
  errors?: Array<{
    row: number
    error: string
  }>
}

export default function ImportBuyersPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const { toast } = useToast()
  
  const [file, setFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      if (!selectedFile.name.endsWith('.csv')) {
        toast({
          title: 'Invalid File Type',
          description: 'Please select a CSV file',
          variant: 'destructive',
        })
        return
      }
      
      if (selectedFile.size > 5 * 1024 * 1024) { // 5MB limit
        toast({
          title: 'File Too Large',
          description: 'Maximum file size is 5MB',
          variant: 'destructive',
        })
        return
      }

      setFile(selectedFile)
      setResult(null)
    }
  }

  const handleImport = async () => {
    if (!file || !session?.user?.id) return

    setImporting(true)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/buyers/import', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        if (data.validationErrors) {
          setResult({
            success: false,
            imported: 0,
            total: data.totalRows || 0,
            validationErrors: data.validationErrors,
          })
        } else {
          throw new Error(data.error || 'Import failed')
        }
      } else {
        setResult(data)
        toast({
          title: 'Import Complete',
          description: `Successfully imported ${data.imported} of ${data.total} buyers`,
        })
      }
    } catch (error) {
      toast({
        title: 'Import Failed',
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
        variant: 'destructive',
      })
    }
    setImporting(false)
  }

  const downloadSampleCSV = () => {
    const sampleData = [
      'fullName,email,phone,city,propertyType,bhk,purpose,budgetMin,budgetMax,timeline,source,notes,tags,status',
      'John Doe,john@example.com,9876543210,Chandigarh,Apartment,3,Buy,5000000,8000000,0-3m,Website,"Looking for 3BHK apartment","urgent,verified",New',
      'Jane Smith,jane@example.com,9876543211,Mohali,Villa,4,Buy,15000000,25000000,3-6m,Referral,"Luxury villa with garden","luxury,garden",Qualified'
    ].join('\n')

    const blob = new Blob([sampleData], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'buyers_sample.csv'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  return (
    <AuthGuard>
      <div className="container mx-auto py-6 px-4 max-w-4xl">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/buyers">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Buyers
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Import Buyers</h1>
            <p className="text-muted-foreground">
              Bulk import buyer leads from CSV file
            </p>
          </div>
        </div>

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>Import Instructions</CardTitle>
            <CardDescription>
              Follow these guidelines to ensure successful import
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-2">File Requirements</h4>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  <li>• CSV format only</li>
                  <li>• Maximum 200 rows</li>
                  <li>• Maximum 5MB file size</li>
                  <li>• UTF-8 encoding recommended</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-semibold mb-2">Required Columns</h4>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  <li>• fullName (2-80 characters)</li>
                  <li>• phone (10-15 digits)</li>
                  <li>• city (Chandigarh|Mohali|Zirakpur|Panchkula|Other)</li>
                  <li>• propertyType, purpose, timeline, source</li>
                </ul>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={downloadSampleCSV}>
                <Download className="h-4 w-4 mr-2" />
                Download Sample CSV
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* File Upload */}
        <Card>
          <CardHeader>
            <CardTitle>Select CSV File</CardTitle>
            <CardDescription>
              Choose the CSV file containing buyer data to import
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="h-8 w-8 mb-2 text-gray-500" />
                  <p className="text-sm text-gray-500">
                    {file ? file.name : 'Click to upload CSV file'}
                  </p>
                  <p className="text-xs text-gray-500">
                    CSV files up to 5MB
                  </p>
                </div>
                <input
                  type="file"
                  className="hidden"
                  accept=".csv"
                  onChange={handleFileChange}
                />
              </label>
            </div>

            {file && (
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                <div>
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <Button
                  onClick={handleImport}
                  disabled={importing}
                >
                  {importing ? 'Importing...' : 'Import Buyers'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Results */}
        {result && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                {result.success ? (
                  <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-600 mr-2" />
                )}
                Import Results
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-green-600">
                    {result.imported}
                  </p>
                  <p className="text-sm text-muted-foreground">Imported</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {result.total}
                  </p>
                  <p className="text-sm text-muted-foreground">Total Rows</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-red-600">
                    {(result.validationErrors?.length || 0) + (result.errors?.length || 0)}
                  </p>
                  <p className="text-sm text-muted-foreground">Errors</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-blue-600">
                    {result.total > 0 ? Math.round((result.imported / result.total) * 100) : 0}%
                  </p>
                  <p className="text-sm text-muted-foreground">Success Rate</p>
                </div>
              </div>

              {/* Validation Errors */}
              {result.validationErrors && result.validationErrors.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Validation Errors</h4>
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {result.validationErrors.slice(0, 10).map((error, index) => (
                      <div key={index} className="p-2 bg-red-50 border border-red-200 rounded text-sm">
                        <p className="font-medium text-red-800">
                          Row {error.row}: {error.error}
                        </p>
                        <p className="text-red-600 text-xs mt-1">
                          Data: {JSON.stringify(error.data)}
                        </p>
                      </div>
                    ))}
                    {result.validationErrors.length > 10 && (
                      <p className="text-sm text-muted-foreground">
                        ... and {result.validationErrors.length - 10} more errors
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Import Errors */}
              {result.errors && result.errors.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Import Errors</h4>
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {result.errors.slice(0, 10).map((error, index) => (
                      <div key={index} className="p-2 bg-red-50 border border-red-200 rounded text-sm">
                        <p className="font-medium text-red-800">
                          Row {error.row}: {error.error}
                        </p>
                      </div>
                    ))}
                    {result.errors.length > 10 && (
                      <p className="text-sm text-muted-foreground">
                        ... and {result.errors.length - 10} more errors
                      </p>
                    )}
                  </div>
                </div>
              )}

              {result.success && result.imported > 0 && (
                <div className="flex justify-end">
                  <Link href="/buyers">
                    <Button>View Imported Buyers</Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
    </AuthGuard>
  )
}