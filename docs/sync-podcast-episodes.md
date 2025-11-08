# Sync Podcast Episodes API Endpoint

## Overview

The `sync-podcast-episodes` endpoint allows authenticated users to sync podcast episodes from an RSS feed into the Payload CMS `podcast-episodes` collection.

## Endpoint Details

- **URL**: `/api/sync-podcast-episodes`
- **Method**: `POST`
- **Authentication**: Required (must be logged in)
- **Content-Type**: `application/json`

## Request Format

### Request Body

```json
{
  "feedUrl": "https://transformation-inside-out.podigee.io/feed/mp3"
}
```

### Parameters

| Parameter | Type   | Required | Description                           |
|-----------|--------|----------|---------------------------------------|
| feedUrl   | string | Yes      | The URL of the podcast RSS feed       |

## Response Format

### Success Response (200 OK)

```json
{
  "message": "Sync completed successfully",
  "totalEpisodesInFeed": 50,
  "newEpisodesCreated": 5,
  "skippedEpisodes": 45,
  "errors": []
}
```

### Response Fields

| Field                | Type     | Description                                        |
|---------------------|----------|-----------------------------------------------------|
| message             | string   | Status message                                      |
| totalEpisodesInFeed | number   | Total number of episodes found in the RSS feed      |
| newEpisodesCreated  | number   | Number of new episodes created in the collection    |
| skippedEpisodes     | number   | Number of episodes skipped (already exist)          |
| errors              | string[] | Array of error messages (if any)                    |

## Error Responses

### 401 Unauthorized

```json
{
  "error": "Unauthorized. You must be logged in to sync podcast episodes."
}
```

### 400 Bad Request - Invalid URL

```json
{
  "error": "Invalid feedUrl format. Please provide a valid URL."
}
```

### 400 Bad Request - Parsing Failed

```json
{
  "error": "Failed to parse RSS feed. Please check the URL and try again.",
  "details": "Error details from parser"
}
```

### 500 Internal Server Error

```json
{
  "error": "An unexpected error occurred while syncing podcast episodes.",
  "details": "Error details"
}
```

## Example Usage

### Using cURL

```bash
curl -X POST http://localhost:3000/api/sync-podcast-episodes \
  -H "Content-Type: application/json" \
  -H "Cookie: payload-token=YOUR_AUTH_TOKEN" \
  -d '{
    "feedUrl": "https://transformation-inside-out.podigee.io/feed/mp3"
  }'
```

### Using JavaScript (fetch)

```javascript
const response = await fetch('/api/sync-podcast-episodes', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  credentials: 'include', // Important: includes auth cookies
  body: JSON.stringify({
    feedUrl: 'https://transformation-inside-out.podigee.io/feed/mp3'
  })
});

const result = await response.json();
console.log(result);
```

## How It Works

1. **Authentication Check**: Verifies that the user is logged in
2. **URL Validation**: Ensures the provided feed URL is valid
3. **RSS Parsing**: Parses the RSS feed using the `rss-parser` library
4. **Duplicate Detection**: Checks each episode's GUID against existing episodes in the `podcast-episodes` collection
5. **Episode Creation**: Creates new documents only for episodes that don't already exist
6. **Response**: Returns a summary of the sync operation

## Episode Matching

Episodes are identified by the `podigeeGuid` field, which is extracted from:
1. The RSS item's `guid` field (preferred)
2. The RSS item's `link` field (fallback)
3. The RSS item's `title` field (last resort)

This ensures that duplicate episodes are not created even if the feed is synced multiple times.

## Mapped Fields

The following RSS feed fields are mapped to the `podcast-episodes` collection:

| RSS Field       | Collection Field | Notes                                    |
|----------------|------------------|------------------------------------------|
| guid           | podigeeGuid      | Unique identifier                         |
| title          | title            | Episode title                             |
| link           | link             | Episode URL                               |
| pubDate        | pubDate          | Publication date (ISO 8601 format)        |
| description    | description      | Episode description                       |

## Notes

- Only **new** episodes are created; existing episodes are skipped
- The endpoint is **idempotent**: running it multiple times with the same feed won't create duplicates
- Episodes without a valid GUID, link, or title will be skipped and reported in the errors array
- Network errors and invalid RSS feeds are handled gracefully with appropriate error messages

