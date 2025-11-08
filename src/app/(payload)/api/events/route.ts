import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { NextRequest, NextResponse } from 'next/server'

interface DateEntry {
  startDate: string
  endDate: string
  id?: string
}

interface SeminarDoc {
  id: string
  title: string
  dates?: DateEntry[]
}

interface WebinarDoc {
  id: string
  title: string
  dates?: DateEntry[]
}

interface EventResponse {
  title: string
  startDate: string
  endDate: string
  doc: {
    relationTo: 'seminars' | 'webinars'
    value: string
  }
}

export const GET = async (req: NextRequest) => {
  try {
    // Get payload instance
    const payload = await getPayload({
      config: configPromise,
    })

    // Check authentication - verify user is logged in
    const { user } = await payload.auth({ headers: req.headers })
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized. You must be logged in to access events.' },
        { status: 401 }
      )
    }

    // Get current date/time for comparison
    const now = new Date()

    // Fetch all seminars
    const seminarsResult = await payload.find({
      collection: 'seminars',
      limit: 1000, // Adjust if you have more seminars
      depth: 0,
    })

    // Fetch all webinars
    const webinarsResult = await payload.find({
      collection: 'webinars',
      limit: 1000, // Adjust if you have more webinars
      depth: 0,
    })

    // Prepare the events array
    const events: EventResponse[] = []

    // Process seminars
    for (const seminar of seminarsResult.docs as SeminarDoc[]) {
      if (seminar.dates && Array.isArray(seminar.dates)) {
        for (const dateEntry of seminar.dates) {
          // Check if startDate is in the future
          const startDate = new Date(dateEntry.startDate)
          
          if (startDate > now) {
            events.push({
              title: seminar.title,
              startDate: dateEntry.startDate,
              endDate: dateEntry.endDate,
              doc: {
                relationTo: 'seminars',
                value: seminar.id,
              },
            })
          }
        }
      }
    }

    // Process webinars
    for (const webinar of webinarsResult.docs as WebinarDoc[]) {
      if (webinar.dates && Array.isArray(webinar.dates)) {
        for (const dateEntry of webinar.dates) {
          // Check if startDate is in the future
          const startDate = new Date(dateEntry.startDate)
          
          if (startDate > now) {
            events.push({
              title: webinar.title,
              startDate: dateEntry.startDate,
              endDate: dateEntry.endDate,
              doc: {
                relationTo: 'webinars',
                value: webinar.id,
              },
            })
          }
        }
      }
    }

    // Sort events by startDate ascending (soonest first)
    events.sort((a, b) => {
      const dateA = new Date(a.startDate)
      const dateB = new Date(b.startDate)
      return dateA.getTime() - dateB.getTime()
    })

    // Return the events array
    return NextResponse.json(events, { status: 200 })

  } catch (error) {
    console.error('Unexpected error in events endpoint:', error)
    return NextResponse.json(
      {
        error: 'An unexpected error occurred while fetching events.',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

