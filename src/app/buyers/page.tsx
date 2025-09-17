'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { debounce, formatBudgetRange, formatPhoneNumber } from '@/lib/utils'
import { Plus, Search, Download, Upload, Edit, Eye, MoreHorizontal } from 'lucide-react'
import Link from 'next/link'
import AuthGuard from '@/components/auth-guard'

interface Buyer {
  id: string
  fullName: string
  email?: string
  phone: string
  city: string
  propertyType: string
  bhk?: string
  purpose: string
  budgetMin?: number
  budgetMax?: number
  timeline: string
  source: string
  status: string
  notes?: string
  tags: string[]
  ownerId: string
  createdAt: string
  updatedAt: string
  ownerName?: string
}

interface BuyersResponse {
  buyers: Buyer[]
  total: number
  totalPages: number
  currentPage: number
}

const statusColors = {
  New: 'bg-blue-100 text-blue-800',
  Qualified: 'bg-green-100 text-green-800',
  Contacted: 'bg-yellow-100 text-yellow-800',
  Visited: 'bg-purple-100 text-purple-800',
  Negotiation: 'bg-orange-100 text-orange-800',
  Converted: 'bg-emerald-100 text-emerald-800',
  Dropped: 'bg-red-100 text-red-800',
}

export default function BuyersPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()

  const [buyers, setBuyers] = useState<Buyer[]>([])
  const [loading, setLoading] = useState(true)
  const [totalPages, setTotalPages] = useState(1)
  const [currentPage, setCurrentPage] = useState(1)
  const [total, setTotal] = useState(0)
  
  // Filters
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [city, setCity] = useState(searchParams.get('city') || 'ALL_CITIES')
  const [propertyType, setPropertyType] = useState(searchParams.get('propertyType') || 'ALL_TYPES')
  const [status, setStatus] = useState(searchParams.get('status') || 'ALL_STATUS')
  const [timeline, setTimeline] = useState(searchParams.get('timeline') || 'ALL_TIMELINES')

  const fetchBuyers = useCallback(async () => {
    if (!session?.user?.id) return

    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page', currentPage.toString())
      if (search) params.set('search', search)
      if (city && !city.startsWith('ALL_')) params.set('city', city)
      if (propertyType && !propertyType.startsWith('ALL_')) params.set('propertyType', propertyType)
      if (status && !status.startsWith('ALL_')) params.set('status', status)
      if (timeline && !timeline.startsWith('ALL_')) params.set('timeline', timeline)

      const response = await fetch(`/api/buyers?${params}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch buyers')
      }

      const data: BuyersResponse = await response.json()
      setBuyers(data.buyers)
      setTotalPages(data.totalPages)
      setTotal(data.total)
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load buyers',
        variant: 'destructive',
      })
    }
    setLoading(false)
  }, [session, currentPage, search, city, propertyType, status, timeline, toast])

  // Debounced search
  const debouncedSearch = useCallback(
    debounce((searchTerm: string) => {
      setSearch(searchTerm)
      setCurrentPage(1)
    }, 500),
    []
  )

  const updateURL = useCallback(() => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (city) params.set('city', city)
    if (propertyType) params.set('propertyType', propertyType)
    if (status) params.set('status', status)
    if (timeline) params.set('timeline', timeline)
    if (currentPage > 1) params.set('page', currentPage.toString())

    const newURL = params.toString() ? `?${params.toString()}` : ''
    router.replace(`/buyers${newURL}`, { scroll: false })
  }, [search, city, propertyType, status, timeline, currentPage, router])

  useEffect(() => {
    fetchBuyers()
  }, [fetchBuyers])

  useEffect(() => {
    updateURL()
  }, [updateURL])

  const handleExport = async () => {
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (city && !city.startsWith('ALL_')) params.set('city', city)
      if (propertyType && !propertyType.startsWith('ALL_')) params.set('propertyType', propertyType)
      if (status && !status.startsWith('ALL_')) params.set('status', status)
      if (timeline && !timeline.startsWith('ALL_')) params.set('timeline', timeline)

      const response = await fetch(`/api/buyers/export?${params}`)
      
      if (!response.ok) {
        throw new Error('Failed to export data')
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `buyers_export_${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)

      toast({
        title: 'Success',
        description: 'Buyers exported successfully',
      })
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to export buyers',
        variant: 'destructive',
      })
    }
  }

  const clearFilters = () => {
    setSearch('')
    setCity('ALL_CITIES')
    setPropertyType('ALL_TYPES')
    setStatus('ALL_STATUS')
    setTimeline('ALL_TIMELINES')
    setCurrentPage(1)
  }

  return (
    <AuthGuard>
      <div className="container mx-auto py-6 px-4">
      <div className="flex flex-col space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Buyer Leads</h1>
            <p className="text-muted-foreground">
              Manage and track your buyer leads
            </p>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Link href="/buyers/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add New Buyer
              </Button>
            </Link>
            
            <Link href="/buyers/import">
              <Button variant="outline">
                <Upload className="h-4 w-4 mr-2" />
                Import CSV
              </Button>
            </Link>
            
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Search className="h-5 w-5 mr-2" />
              Search & Filter
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
              <div className="lg:col-span-2">
                <Input
                  placeholder="Search by name, phone, or email..."
                  defaultValue={search}
                  onChange={(e) => debouncedSearch(e.target.value)}
                />
              </div>
              
              <Select value={city} onValueChange={setCity}>
                <SelectTrigger>
                  <SelectValue placeholder="City" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL_CITIES">All Cities</SelectItem>
                  <SelectItem value="Chandigarh">Chandigarh</SelectItem>
                  <SelectItem value="Mohali">Mohali</SelectItem>
                  <SelectItem value="Zirakpur">Zirakpur</SelectItem>
                  <SelectItem value="Panchkula">Panchkula</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>

              <Select value={propertyType} onValueChange={setPropertyType}>
                <SelectTrigger>
                  <SelectValue placeholder="Property Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL_TYPES">All Types</SelectItem>
                  <SelectItem value="Apartment">Apartment</SelectItem>
                  <SelectItem value="Villa">Villa</SelectItem>
                  <SelectItem value="Plot">Plot</SelectItem>
                  <SelectItem value="Office">Office</SelectItem>
                  <SelectItem value="Retail">Retail</SelectItem>
                </SelectContent>
              </Select>

              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL_STATUS">All Status</SelectItem>
                  <SelectItem value="New">New</SelectItem>
                  <SelectItem value="Qualified">Qualified</SelectItem>
                  <SelectItem value="Contacted">Contacted</SelectItem>
                  <SelectItem value="Visited">Visited</SelectItem>
                  <SelectItem value="Negotiation">Negotiation</SelectItem>
                  <SelectItem value="Converted">Converted</SelectItem>
                  <SelectItem value="Dropped">Dropped</SelectItem>
                </SelectContent>
              </Select>

              <Select value={timeline} onValueChange={setTimeline}>
                <SelectTrigger>
                  <SelectValue placeholder="Timeline" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL_TIMELINES">All Timelines</SelectItem>
                  <SelectItem value="0-3m">0-3 months</SelectItem>
                  <SelectItem value="3-6m">3-6 months</SelectItem>
                  <SelectItem value=">6m">6+ months</SelectItem>
                  <SelectItem value="Exploring">Exploring</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {(search || (city && !city.startsWith('ALL_')) || (propertyType && !propertyType.startsWith('ALL_')) || (status && !status.startsWith('ALL_')) || (timeline && !timeline.startsWith('ALL_'))) && (
              <div className="mt-4">
                <Button variant="outline" onClick={clearFilters}>
                  Clear Filters
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Results Summary */}
        <div className="text-sm text-muted-foreground">
          {loading ? 'Loading...' : `Showing ${buyers.length} of ${total} buyers`}
        </div>

        {/* Buyers List */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="h-3 bg-gray-200 rounded"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : buyers.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center">
              <p className="text-muted-foreground">No buyers found. Try adjusting your filters or add a new buyer.</p>
              <Link href="/buyers/new">
                <Button className="mt-4">Add New Buyer</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {buyers.map((buyer) => (
              <Card key={buyer.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{buyer.fullName}</CardTitle>
                      <CardDescription>
                        {formatPhoneNumber(buyer.phone)}
                        {buyer.email && ` • ${buyer.email}`}
                      </CardDescription>
                    </div>
                    <Badge className={statusColors[buyer.status as keyof typeof statusColors]}>
                      {buyer.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Location:</span>
                      <span>{buyer.city}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Property:</span>
                      <span>
                        {buyer.propertyType}
                        {buyer.bhk && ` (${buyer.bhk} BHK)`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Purpose:</span>
                      <span>{buyer.purpose}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Budget:</span>
                      <span>{formatBudgetRange(buyer.budgetMin, buyer.budgetMax)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Timeline:</span>
                      <span>{buyer.timeline}</span>
                    </div>
                    {buyer.tags && buyer.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {buyer.tags.slice(0, 3).map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                        {buyer.tags.length > 3 && (
                          <Badge variant="secondary" className="text-xs">
                            +{buyer.tags.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
                <CardFooter className="flex justify-between">
                  <div className="text-xs text-muted-foreground">
                    Updated: {new Date(buyer.updatedAt).toLocaleDateString()}
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/buyers/${buyer.id}`}>
                      <Button size="sm" variant="outline">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link href={`/buyers/${buyer.id}/edit`}>
                      <Button size="sm" variant="outline">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center space-x-2">
            <Button
              variant="outline"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1 || loading}
            >
              Previous
            </Button>
            
            <span className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </span>
            
            <Button
              variant="outline"
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages || loading}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
    </AuthGuard>
  )
}