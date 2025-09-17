'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { formatBudgetRange, formatPhoneNumber } from '@/lib/utils'
import { ArrowLeft, Edit, Trash2, Phone, Mail, MapPin, Clock } from 'lucide-react'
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
}

interface History {
  id: string
  changedAt: string
  diff: any
  changedByName?: string
  changedByEmail?: string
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

export default function BuyerDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { data: session } = useSession()
  const router = useRouter()
  const { toast } = useToast()
  
  const [buyer, setBuyer] = useState<Buyer | null>(null)
  const [history, setHistory] = useState<History[]>([])
  const [buyerId, setBuyerId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)

  // Resolve params first
  useEffect(() => {
    params.then(resolvedParams => {
      setBuyerId(resolvedParams.id)
    })
  }, [params])

  useEffect(() => {
    if (!session?.user?.id || !buyerId) return

    const fetchBuyer = async () => {
      try {
        const response = await fetch(`/api/buyers/${buyerId}`)
        
        if (!response.ok) {
          if (response.status === 404) {
            toast({
              title: 'Not Found',
              description: 'Buyer not found or access denied',
              variant: 'destructive',
            })
            router.push('/buyers')
            return
          }
          throw new Error('Failed to fetch buyer')
        }

        const data = await response.json()
        setBuyer(data.buyer)
        setHistory(data.history || [])
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to load buyer details',
          variant: 'destructive',
        })
        router.push('/buyers')
      }
      setLoading(false)
    }

    fetchBuyer()
  }, [session, buyerId, router, toast])

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this buyer? This action cannot be undone.')) {
      return
    }

    setDeleting(true)
    try {
      const response = await fetch(`/api/buyers/${buyerId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete buyer')
      }

      toast({
        title: 'Success',
        description: 'Buyer deleted successfully',
      })

      router.push('/buyers')
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete buyer',
        variant: 'destructive',
      })
    }
    setDeleting(false)
  }

  if (!session) {
    return <div>Loading...</div>
  }

  if (loading) {
    return (
      <div className="container mx-auto py-6 px-4 max-w-4xl">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    )
  }

  if (!buyer) {
    return (
      <div className="container mx-auto py-6 px-4 max-w-4xl">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Buyer Not Found</h1>
          <Link href="/buyers">
            <Button>Back to Buyers</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <AuthGuard>
      <div className="container mx-auto py-6 px-4 max-w-4xl">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <Link href="/buyers">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Buyers
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold">{buyer.fullName}</h1>
              <p className="text-muted-foreground">Buyer Details</p>
            </div>
          </div>

          <div className="flex gap-2">
            <Link href={`/buyers/${buyer.id}/edit`}>
              <Button variant="outline">
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
            </Link>
            <Button 
              variant="destructive" 
              onClick={handleDelete}
              disabled={deleting}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </div>

        {/* Main Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Phone className="h-5 w-5 mr-2" />
                Contact Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">{formatPhoneNumber(buyer.phone)}</p>
                  <p className="text-sm text-muted-foreground">Primary Phone</p>
                </div>
              </div>
              
              {buyer.email && (
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{buyer.email}</p>
                    <p className="text-sm text-muted-foreground">Email</p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">{buyer.city}</p>
                  <p className="text-sm text-muted-foreground">City</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">{buyer.timeline}</p>
                  <p className="text-sm text-muted-foreground">Timeline</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Property Requirements */}
          <Card>
            <CardHeader>
              <CardTitle>Property Requirements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Property Type</p>
                <p className="font-medium">
                  {buyer.propertyType}
                  {buyer.bhk && ` (${buyer.bhk} BHK)`}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Purpose</p>
                <p className="font-medium">{buyer.purpose}</p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Budget Range</p>
                <p className="font-medium">
                  {formatBudgetRange(buyer.budgetMin, buyer.budgetMax)}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Source</p>
                <p className="font-medium">{buyer.source}</p>
              </div>
            </CardContent>
          </Card>

          {/* Status & Tracking */}
          <Card>
            <CardHeader>
              <CardTitle>Status & Tracking</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Current Status</p>
                <Badge className={statusColors[buyer.status as keyof typeof statusColors]}>
                  {buyer.status}
                </Badge>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Created</p>
                <p className="font-medium">
                  {new Date(buyer.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                  })}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Last Updated</p>
                <p className="font-medium">
                  {new Date(buyer.updatedAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                  })}
                </p>
              </div>

              {buyer.tags && buyer.tags.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Tags</p>
                  <div className="flex flex-wrap gap-1">
                    {buyer.tags.map((tag) => (
                      <Badge key={tag} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Notes */}
        {buyer.notes && (
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap">{buyer.notes}</p>
            </CardContent>
          </Card>
        )}

        {/* History */}
        {history.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Change History</CardTitle>
              <CardDescription>
                Last 5 changes to this buyer record
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {history.map((record) => (
                  <div key={record.id} className="border-l-2 border-gray-200 pl-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium">
                          {record.changedByName || 'Unknown User'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(record.changedAt).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                    
                    <div className="mt-2 text-sm">
                      {record.diff.action === 'created' ? (
                        <p className="text-green-600">Created this buyer record</p>
                      ) : (
                        <div className="space-y-1">
                          {Object.entries(record.diff).map(([field, change]) => {
                            if (field === 'action') return null
                            return (
                              <p key={field}>
                                Changed <span className="font-medium">{field}</span>
                                {typeof change === 'object' && change && 'from' in change && 'to' in change
                                  ? ` from "${change.from}" to "${change.to}"`
                                  : ''
                                }
                              </p>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
    </AuthGuard>
  )
}