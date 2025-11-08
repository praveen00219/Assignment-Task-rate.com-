import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { NextRequest, NextResponse } from 'next/server'
import Parser from 'rss-parser'

interface SyncRequestBody {
  feedUrl: string
}

interface RSSItem {
  title?: string
  link?: string
  pubDate?: string
  contentSnippet?: string
  content?: string
  guid?: string
  [key: string]: any
}

export const POST = async (req: NextRequest) => {
  try {
    // Get payload instance
    const payload = await getPayload({
      config: configPromise,
    })

    // Check authentication - verify user is logged in
    const { user } = await payload.auth({ headers: req.headers })
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized. You must be logged in to sync podcast episodes.' },
        { status: 401 }
      )
    }

    // Parse request body
    let body: SyncRequestBody
    try {
      body = await req.json()
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid request body. Expected JSON with feedUrl property.' },
        { status: 400 }
      )
    }

    const { feedUrl } = body

    // Validate feedUrl
    if (!feedUrl || typeof feedUrl !== 'string') {
      return NextResponse.json(
        { error: 'feedUrl is required and must be a valid string.' },
        { status: 400 }
      )
    }

    // Validate URL format
    try {
      new URL(feedUrl)
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid feedUrl format. Please provide a valid URL.' },
        { status: 400 }
      )
    }

    // Initialize RSS parser
    const parser = new Parser({
      customFields: {
        item: [
          ['guid', 'guid'],
          ['description', 'description'],
        ],
      },
    })

    // Parse RSS feed
    let feed
    try {
      feed = await parser.parseURL(feedUrl)
    } catch (error) {
      console.error('Error parsing RSS feed:', error)
      return NextResponse.json(
        { 
          error: 'Failed to parse RSS feed. Please check the URL and try again.',
          details: error instanceof Error ? error.message : 'Unknown error'
        },
        { status: 400 }
      )
    }

    // Check for items in the feed
    if (!feed.items || feed.items.length === 0) {
      return NextResponse.json(
        { 
          message: 'No episodes found in the RSS feed.',
          newEpisodesCreated: 0,
          skippedEpisodes: 0
        },
        { status: 200 }
      )
    }

    // Process each episode
    const results = {
      newEpisodesCreated: 0,
      skippedEpisodes: 0,
      errors: [] as string[],
    }

    for (const item of feed.items as RSSItem[]) {
      try {
        // Extract GUID - this is our unique identifier
        const guid = item.guid || item.link || item.title

        if (!guid) {
          results.errors.push('Skipped episode: missing GUID, link, and title')
          results.skippedEpisodes++
          continue
        }

        // Check if episode already exists
        const existingEpisode = await payload.find({
          collection: 'podcast-episodes',
          where: {
            podigeeGuid: {
              equals: guid,
            },
          },
          limit: 1,
        })

        // Skip if episode already exists
        if (existingEpisode.docs.length > 0) {
          results.skippedEpisodes++
          continue
        }

        // Extract episode data
        const title = item.title || 'Untitled Episode'
        const link = item.link || ''
        const pubDate = item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString()
        const description = item.contentSnippet || item.content || item.description || ''

        // Validate required fields
        if (!link) {
          results.errors.push(`Skipped episode "${title}": missing link`)
          results.skippedEpisodes++
          continue
        }

        // Create new episode
        await payload.create({
          collection: 'podcast-episodes',
          data: {
            title,
            podigeeGuid: guid,
            pubDate,
            link,
            description,
          },
        })

        results.newEpisodesCreated++
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        results.errors.push(`Error processing episode: ${errorMessage}`)
        results.skippedEpisodes++
      }
    }

    // Return success response
    return NextResponse.json(
      {
        message: 'Sync completed successfully',
        totalEpisodesInFeed: feed.items.length,
        newEpisodesCreated: results.newEpisodesCreated,
        skippedEpisodes: results.skippedEpisodes,
        errors: results.errors.length > 0 ? results.errors : undefined,
      },
      { status: 200 }
    )

  } catch (error) {
    console.error('Unexpected error in sync-podcast-episodes:', error)
    return NextResponse.json(
      {
        error: 'An unexpected error occurred while syncing podcast episodes.',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

