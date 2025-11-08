# Events API Endpoint

## Overview

The `events` endpoint returns a flat list of all upcoming seminars and webinars, sorted by start date. Each date entry from seminars and webinars is returned as a separate event item.

## Endpoint Details

- **URL**: `/api/events`
- **Method**: `GET`
- **Authentication**: Required (must be logged in)

## Response Format

### Success Response (200 OK)

```json
[
  {
    "title": "Test Seminar 1",
    "startDate": "2025-05-10T19:30:00.000Z",
    "endDate": "2025-05-10T21:00:00.000Z",
    "doc": {
      "relationTo": "seminars",
      "value": "f47ac10b-58cc-4372-a567-0e02b2c3d479"
    }
  },
  {
    "title": "Webinar Example A",
    "startDate": "2025-05-12T18:00:00.000Z",
    "endDate": "2025-05-12T20:00:00.000Z",
    "doc": {
      "relationTo": "webinars",
      "value": "3c9d7d20-ff61-11ec-b939-0242ac120002"
    }
  },
  {
    "title": "Test Seminar 2",
    "startDate": "2025-06-01T17:00:00.000Z",
    "endDate": "2025-06-01T19:30:00.000Z",
    "doc": {
      "relationTo": "seminars",
      "value": "7d444840-9dc0-11d1-b245-5ffdce74fad2"
    }
  }
]
```

### Response Fields

Each event object contains:

| Field     | Type   | Description                                                |
|-----------|--------|------------------------------------------------------------|
| title     | string | The title of the seminar or webinar                        |
| startDate | string | ISO 8601 formatted start date/time of the event            |
| endDate   | string | ISO 8601 formatted end date/time of the event              |
| doc       | object | Reference to the source document                           |

### Doc Object

| Field      | Type   | Description                                           |
|------------|--------|-------------------------------------------------------|
| relationTo | string | The collection name: either "seminars" or "webinars"  |
| value      | string | The unique ID of the seminar or webinar document      |

## Behavior

### Filtering
- Only returns events where `startDate` is in the future (greater than the current date/time)
- Includes both seminars and webinars in a single flat list

### Flattening
- If a seminar or webinar has multiple dates, each date is returned as a separate event item
- Example: A seminar with 3 upcoming dates will appear as 3 separate items in the response

### Sorting
- Events are sorted by `startDate` in ascending order
- The soonest events appear first

## Error Responses

### 401 Unauthorized

```json
{
  "error": "Unauthorized. You must be logged in to access events."
}
```

Returned when the request is made without proper authentication.

### 500 Internal Server Error

```json
{
  "error": "An unexpected error occurred while fetching events.",
  "details": "Error details"
}
```

Returned when an unexpected error occurs during processing.

## Example Usage

### Using cURL

```bash
curl -X GET http://localhost:3000/api/events \
  -H "Cookie: payload-token=YOUR_AUTH_TOKEN"
```

### Using JavaScript (fetch)

```javascript
const response = await fetch('/api/events', {
  method: 'GET',
  credentials: 'include', // Important: includes auth cookies
});

const events = await response.json();
console.log(events);
```

### Using JavaScript with Error Handling

```javascript
try {
  const response = await fetch('/api/events', {
    method: 'GET',
    credentials: 'include',
  });

  if (!response.ok) {
    const error = await response.json();
    console.error('Error fetching events:', error);
    return;
  }

  const events = await response.json();
  
  // Process events
  events.forEach(event => {
    console.log(`${event.title} - ${new Date(event.startDate).toLocaleDateString()}`);
  });
  
} catch (error) {
  console.error('Network error:', error);
}
```

## Use Cases

### Display Upcoming Events Calendar

```javascript
const events = await fetch('/api/events', {
  credentials: 'include'
}).then(res => res.json());

// Group by month
const eventsByMonth = events.reduce((acc, event) => {
  const month = new Date(event.startDate).toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long' 
  });
  
  if (!acc[month]) acc[month] = [];
  acc[month].push(event);
  
  return acc;
}, {});
```

### Get Next Upcoming Event

```javascript
const events = await fetch('/api/events', {
  credentials: 'include'
}).then(res => res.json());

const nextEvent = events[0]; // Already sorted by startDate
console.log('Next event:', nextEvent.title);
```

### Filter by Type (Seminars or Webinars)

```javascript
const events = await fetch('/api/events', {
  credentials: 'include'
}).then(res => res.json());

const seminars = events.filter(e => e.doc.relationTo === 'seminars');
const webinars = events.filter(e => e.doc.relationTo === 'webinars');
```

## Performance Considerations

- The endpoint currently fetches up to 1000 seminars and 1000 webinars
- If your database grows beyond these limits, consider:
  - Increasing the limit parameter
  - Implementing pagination
  - Adding query parameters to filter results on the server side
- Results are computed on each request (not cached)

## Notes

- The endpoint processes all seminars and webinars, then filters for upcoming dates
- Date comparison uses the server's current time
- Empty dates arrays are handled gracefully (no events returned for that document)
- The response is always an array, even if empty (no upcoming events)

