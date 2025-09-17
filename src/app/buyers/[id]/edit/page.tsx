'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { updateBuyerSchema, type UpdateBuyerData } from '@/lib/validation/buyer'
import { ArrowLeft } from 'lucide-react'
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

export default function EditBuyerPage({ params }: { params: Promise<{ id: string }> }) {
  const { data: session } = useSession()
  const router = useRouter()
  const { toast } = useToast()
  const [buyer, setBuyer] = useState<Buyer | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [buyerId, setBuyerId] = useState<string | null>(null)

  const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm<UpdateBuyerData>({
    resolver: zodResolver(updateBuyerSchema),
  })

  const watchedCity = watch('city')
  const watchedPropertyType = watch('propertyType')
  const watchedBhk = watch('bhk')
  const watchedPurpose = watch('purpose')
  const watchedSource = watch('source')
  const watchedStatus = watch('status')
  const watchedTimeline = watch('timeline')

  // Resolve params first
  useEffect(() => {
    params.then(resolvedParams => {
      setBuyerId(resolvedParams.id)
    })
  }, [params])

  // Fetch buyer data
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
        
        // Pre-populate form with existing data
        setValue('id', data.buyer.id)
        setValue('updatedAt', data.buyer.updatedAt)
        setValue('fullName', data.buyer.fullName)
        setValue('email', data.buyer.email || '')
        setValue('phone', data.buyer.phone)
        setValue('city', data.buyer.city)
        setValue('propertyType', data.buyer.propertyType)
        setValue('bhk', data.buyer.bhk)
        setValue('purpose', data.buyer.purpose)
        setValue('budgetMin', data.buyer.budgetMin)
        setValue('budgetMax', data.buyer.budgetMax)
        setValue('timeline', data.buyer.timeline)
        setValue('source', data.buyer.source)
        setValue('status', data.buyer.status)
        setValue('notes', data.buyer.notes || '')
        setValue('tags', data.buyer.tags)
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to fetch buyer details',
          variant: 'destructive',
        })
        router.push('/buyers')
      } finally {
        setIsLoading(false)
      }
    }

    fetchBuyer()
  }, [session?.user?.id, buyerId, router, toast, setValue])

  const onSubmit = async (data: UpdateBuyerData) => {
    if (!session?.user?.id) {
      toast({
        title: 'Error',
        description: 'You must be logged in to update a buyer',
        variant: 'destructive',
      })
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/buyers/${buyerId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Failed to update buyer')
      }

      toast({
        title: 'Success',
        description: 'Buyer updated successfully',
      })

      router.push(`/buyers/${buyerId}`)
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update buyer',
        variant: 'destructive',
      })
    }
    setIsSubmitting(false)
  }

  return (
    <AuthGuard>
      <div className="container mx-auto py-6 px-4 max-w-2xl">
        {isLoading ? (
          <div className="space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/3 animate-pulse"></div>
            <div className="h-96 bg-gray-200 rounded animate-pulse"></div>
          </div>
        ) : buyer ? (
          <>
            <div className="flex items-center gap-4 mb-6">
              <Link href={`/buyers/${buyerId}`}>
                <Button variant="outline" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Details
                </Button>
              </Link>
              <div>
                <h1 className="text-3xl font-bold">Edit Buyer</h1>
                <p className="text-muted-foreground">Update buyer information</p>
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Hidden fields */}
              <input type="hidden" {...register('id')} />
              <input type="hidden" {...register('updatedAt')} />
              
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                  <CardDescription>Update the buyer's basic details</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="fullName">Full Name *</Label>
                      <Input
                        id="fullName"
                        {...register('fullName')}
                        placeholder="Enter full name"
                      />
                      {errors.fullName && (
                        <p className="text-sm text-destructive">{errors.fullName.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        {...register('phone')}
                        placeholder="+91 98765 43210"
                      />
                      {errors.phone && (
                        <p className="text-sm text-destructive">{errors.phone.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      {...register('email')}
                      placeholder="buyer@example.com"
                    />
                    {errors.email && (
                      <p className="text-sm text-destructive">{errors.email.message}</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Property Requirements</CardTitle>
                  <CardDescription>Update property preferences and requirements</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="city">City *</Label>
                      <Select value={watchedCity || ''} onValueChange={(value: any) => setValue('city', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select city" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Chandigarh">Chandigarh</SelectItem>
                          <SelectItem value="Mohali">Mohali</SelectItem>
                          <SelectItem value="Zirakpur">Zirakpur</SelectItem>
                          <SelectItem value="Panchkula">Panchkula</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.city && (
                        <p className="text-sm text-destructive">{errors.city.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="propertyType">Property Type *</Label>
                      <Select value={watchedPropertyType || ''} onValueChange={(value: any) => setValue('propertyType', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select property type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Apartment">Apartment</SelectItem>
                          <SelectItem value="Villa">Villa</SelectItem>
                          <SelectItem value="Plot">Plot</SelectItem>
                          <SelectItem value="Office">Office</SelectItem>
                          <SelectItem value="Retail">Retail</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.propertyType && (
                        <p className="text-sm text-destructive">{errors.propertyType.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="bhk">BHK</Label>
                      <Select value={watchedBhk || ''} onValueChange={(value: any) => setValue('bhk', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select BHK" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Studio">Studio</SelectItem>
                          <SelectItem value="1">1 BHK</SelectItem>
                          <SelectItem value="2">2 BHK</SelectItem>
                          <SelectItem value="3">3 BHK</SelectItem>
                          <SelectItem value="4">4 BHK</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.bhk && (
                        <p className="text-sm text-destructive">{errors.bhk.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="purpose">Purpose *</Label>
                      <Select value={watchedPurpose || ''} onValueChange={(value: any) => setValue('purpose', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select purpose" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Buy">Buy</SelectItem>
                          <SelectItem value="Rent">Rent</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.purpose && (
                        <p className="text-sm text-destructive">{errors.purpose.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="budgetMin">Budget Min (₹)</Label>
                      <Input
                        id="budgetMin"
                        type="number"
                        {...register('budgetMin', { valueAsNumber: true })}
                        placeholder="Minimum budget in lakhs"
                      />
                      {errors.budgetMin && (
                        <p className="text-sm text-destructive">{errors.budgetMin.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="budgetMax">Budget Max (₹)</Label>
                      <Input
                        id="budgetMax"
                        type="number"
                        {...register('budgetMax', { valueAsNumber: true })}
                        placeholder="Maximum budget in lakhs"
                      />
                      {errors.budgetMax && (
                        <p className="text-sm text-destructive">{errors.budgetMax.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="source">Source *</Label>
                    <Select value={watchedSource || ''} onValueChange={(value: any) => setValue('source', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select source" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Website">Website</SelectItem>
                        <SelectItem value="Referral">Referral</SelectItem>
                        <SelectItem value="Walk-in">Walk-in</SelectItem>
                        <SelectItem value="Call">Call</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.source && (
                      <p className="text-sm text-destructive">{errors.source.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea
                      id="notes"
                      {...register('notes')}
                      placeholder="Any specific requirements, preferences, or notes..."
                      className="min-h-[100px]"
                    />
                    {errors.notes && (
                      <p className="text-sm text-destructive">{errors.notes.message}</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Status & Timeline</CardTitle>
                  <CardDescription>Update buyer status and timeline</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="status">Status *</Label>
                      <Select value={watchedStatus || ''} onValueChange={(value: any) => setValue('status', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="New">New</SelectItem>
                          <SelectItem value="Qualified">Qualified</SelectItem>
                          <SelectItem value="Contacted">Contacted</SelectItem>
                          <SelectItem value="Visited">Visited</SelectItem>
                          <SelectItem value="Negotiation">Negotiation</SelectItem>
                          <SelectItem value="Converted">Converted</SelectItem>
                          <SelectItem value="Dropped">Dropped</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.status && (
                        <p className="text-sm text-destructive">{errors.status.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="timeline">Purchase Timeline *</Label>
                      <Select value={watchedTimeline || ''} onValueChange={(value: any) => setValue('timeline', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select timeline" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="0-3m">0-3 months</SelectItem>
                          <SelectItem value="3-6m">3-6 months</SelectItem>
                          <SelectItem value=">6m">6+ months</SelectItem>
                          <SelectItem value="Exploring">Exploring</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.timeline && (
                        <p className="text-sm text-destructive">{errors.timeline.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tags">Tags (comma separated)</Label>
                    <Input
                      id="tags"
                      value={watch('tags')?.join(', ') || ''}
                      onChange={(e) => {
                        const tagsString = e.target.value;
                        const tagsArray = tagsString.split(',').map(tag => tag.trim()).filter(tag => tag);
                        setValue('tags', tagsArray);
                      }}
                      placeholder="VIP, Referral, Hot Lead"
                    />
                    {errors.tags && (
                      <p className="text-sm text-destructive">{errors.tags.message}</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <div className="flex gap-4 pt-4">
                <Button type="submit" disabled={isSubmitting} className="flex-1">
                  {isSubmitting ? 'Updating...' : 'Update Buyer'}
                </Button>
                <Link href={`/buyers/${buyerId}`}>
                  <Button type="button" variant="outline" disabled={isSubmitting}>
                    Cancel
                  </Button>
                </Link>
              </div>
            </form>
          </>
        ) : (
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold mb-4">Buyer Not Found</h1>
            <Link href="/buyers">
              <Button>Back to Buyers</Button>
            </Link>
          </div>
        )}
      </div>
    </AuthGuard>
  )
}