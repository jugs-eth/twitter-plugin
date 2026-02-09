# Twitter CLI Skill

A comprehensive CLI for interacting with Twitter/X - posting tweets, managing engagement, analytics, direct messages, and social media automation.

## Current Status

✅ **Working Features:**
- Tweet posting with media support
- Thread creation and management
- Tweet replies and quote tweets
- Engagement (likes, retweets, replies)
- Tweet deletion and management
- Search recent tweets with filters
- User timeline and mentions
- User profile information
- Followers and following lists
- Tweet scheduling (local queue)
- Media upload and attachment
- Direct message sending and listing
- Basic tweet analytics and metrics

⚠️ **Limited Features:**
- Advanced analytics require elevated Twitter API access
- Rate limiting handled by Twitter API (standard limits apply)
- Media upload supports images/videos via URL download

The implementation provides full Twitter functionality with proper OAuth 1.0a authentication and both API v1.1 and v2 endpoint support.

## Installation & Setup

```bash
cd /root/.openclaw/workspace/skills/twitter/
npm install
```

## Environment Requirements

Requires these environment variables in `/root/.openclaw/.env`:
- `TWITTER_API_KEY`
- `TWITTER_API_SECRET`
- `TWITTER_ACCESS_TOKEN`
- `TWITTER_ACCESS_SECRET`
- `TWITTER_BEARER_TOKEN`

## Usage

All commands output structured JSON for easy parsing. Use the shell wrapper or direct invocation:

```bash
# Via shell wrapper (recommended)
./twitter.sh <command> [args]

# Direct invocation
npx ts-node cli.ts <command> [args]
```

## Commands Reference

### Tweet Management

#### `twitter post <text> [media_url]`
Post a new tweet with optional media attachment.
- `text`: Tweet content (max 280 characters)
- `media_url`: Optional URL to image/video to attach

#### `twitter thread <tweet1> <tweet2> [tweet3...]`
Post a thread of connected tweets.
- Multiple text arguments become connected replies

#### `twitter reply <tweet_id> <text>`
Reply to a specific tweet.
- `tweet_id`: ID of tweet to reply to
- `text`: Reply content

#### `twitter quote <tweet_id> <text>`
Quote tweet with additional commentary.
- `tweet_id`: ID of tweet to quote
- `text`: Your commentary

#### `twitter delete <tweet_id>`
Delete one of your tweets.
- `tweet_id`: ID of tweet to delete

### Engagement

#### `twitter retweet <tweet_id>`
Retweet a tweet.
- `tweet_id`: ID of tweet to retweet

#### `twitter like <tweet_id>`
Like a tweet.
- `tweet_id`: ID of tweet to like

#### `twitter unlike <tweet_id>`
Remove like from a tweet.
- `tweet_id`: ID of tweet to unlike

### Content Discovery

#### `twitter search <query> [count]`
Search recent tweets.
- `query`: Search terms and filters
- `count`: Number of results (default 10, max 100)

#### `twitter timeline [count]`
Get your timeline tweets.
- `count`: Number of tweets (default 10, max 100)

#### `twitter mentions [count]`
Get tweets mentioning you.
- `count`: Number of mentions (default 10, max 100)

### User Information

#### `twitter user <username>`
Get user profile information.
- `username`: Username to lookup (without @)

#### `twitter followers <username> [count]`
Get user's followers list.
- `username`: Username to check
- `count`: Number of followers (default 10, max 100)

#### `twitter following <username> [count]`
Get who a user is following.
- `username`: Username to check
- `count`: Number of accounts (default 10, max 100)

### Automation & Scheduling

#### `twitter schedule <date> <text>`
Schedule a tweet for later posting.
- `date`: ISO date string (e.g., "2024-01-01T12:00:00Z")
- `text`: Tweet content
- Saves to local JSON file for cron processing

#### `twitter media-upload <media_url>`
Upload media and get media_id for tweet attachment.
- `media_url`: URL to image/video to upload
- Returns media_id_string for use in other commands

### Direct Messages

#### `twitter dm-send <username> <text>`
Send a direct message.
- `username`: Recipient username (without @)
- `text`: Message content

#### `twitter dm-list [count]`
List recent direct messages.
- `count`: Number of messages (default 10, max 100)

### Analytics

#### `twitter analytics <tweet_id>`
Get engagement metrics for a tweet.
- `tweet_id`: ID of tweet to analyze
- Returns public metrics (likes, retweets, replies, quotes)
- Advanced metrics require elevated API access

## Example Usage

```bash
# Post a simple tweet
./twitter.sh post "Hello from OpenClaw! 🚀"

# Post a tweet with image
./twitter.sh post "Check out this awesome screenshot!" "https://example.com/image.png"

# Create a thread
./twitter.sh thread "1/3 Thread about AI agents" "2/3 They're incredibly useful for automation" "3/3 OpenClaw makes it easy to build them"

# Search for tweets
./twitter.sh search "OpenClaw OR AI agents" 20

# Get user info
./twitter.sh user "elonmusk"

# Schedule a tweet
./twitter.sh schedule "2024-12-31T23:59:00Z" "Happy New Year from my AI assistant!"

# Check tweet analytics
./twitter.sh analytics "1234567890123456789"

# Send a DM
./twitter.sh dm-send "friend_username" "Hey, check out this cool AI tool!"
```

## Rate Limiting

The Twitter API has rate limits:
- 300 tweets per 3-hour window
- 2400 tweet lookups per 15 minutes
- 75 user lookups per 15 minutes
- 15 DM sends per 24 hours

The CLI respects these limits and will return API errors if exceeded.

## Scheduled Tweets

The `schedule` command saves tweets to `scheduled_tweets.json` in the plugin directory. Set up a cron job to process this queue:

```bash
# Example cron entry (runs every minute)
* * * * * cd /root/.openclaw/workspace/skills/twitter && node -e "
const fs = require('fs'); 
const { exec } = require('child_process');
if (fs.existsSync('scheduled_tweets.json')) {
  const tweets = JSON.parse(fs.readFileSync('scheduled_tweets.json'));
  const now = new Date();
  const ready = tweets.filter(t => new Date(t.date) <= now);
  ready.forEach(t => exec(\`./twitter.sh post '\${t.text}'\`));
  const remaining = tweets.filter(t => new Date(t.date) > now);
  fs.writeFileSync('scheduled_tweets.json', JSON.stringify(remaining, null, 2));
}"
```

## Error Handling

All errors are returned as JSON to stderr:
```json
{
  "error": "Twitter API error: Invalid credentials"
}
```

Common error scenarios:
- Missing or invalid API credentials
- Rate limit exceeded
- Tweet too long (>280 characters)
- Media upload failure
- Network connectivity issues

## API Endpoints Used

- **Twitter API v2**: Modern endpoints for tweets, users, DMs
- **Twitter API v1.1**: Legacy endpoints for media upload, some user actions
- **OAuth 1.0a**: User authentication for posting/engagement
- **Bearer Token**: App-only authentication for public data access