# Twitter API Setup Guide

This guide walks you through obtaining the required Twitter API credentials for the OpenClaw Twitter CLI plugin.

## Prerequisites

- Twitter account
- Developer account access (free tier available)
- Email verification on your Twitter account

## Step 1: Apply for Twitter Developer Access

1. **Visit Twitter Developer Portal**
   - Go to [https://developer.twitter.com](https://developer.twitter.com)
   - Click "Sign up" or "Apply for access"

   ![Developer Portal Homepage](description: Screenshot of Twitter developer homepage with "Apply for access" button highlighted)

2. **Choose Account Type**
   - Select "Making a bot" or "Exploring the API" 
   - Choose "Hobbyist" for personal use or "Professional" for business

   ![Account Type Selection](description: Screenshot showing account type selection with hobbyist and professional options)

3. **Describe Your Use Case**
   - Title: "OpenClaw Twitter Integration"
   - Description: "Building an AI assistant integration with Twitter for automated posting, engagement tracking, and social media management"
   - Will you make Twitter content available to government entities? → Usually "No"

4. **Complete Application**
   - Verify your email address
   - Wait for approval (usually instant for basic access)

## Step 2: Create a Twitter App

1. **Access Developer Dashboard**
   - After approval, visit [https://developer.twitter.com/en/portal/dashboard](https://developer.twitter.com/en/portal/dashboard)
   - Click "Create App" or "+ Create Project"

   ![Developer Dashboard](description: Dashboard overview with "Create App" button visible)

2. **Configure Your App**
   - **App Name**: "OpenClaw Twitter CLI" (must be unique)
   - **Description**: "CLI tool for Twitter automation and management via OpenClaw"
   - **Website**: Your website or GitHub profile
   - **Use Case**: Select "Making a bot" 

   ![App Configuration](description: Form showing app name, description, and website URL fields)

3. **Set App Permissions**
   - Go to "Settings" tab → "App permissions"
   - Select "Read and write and Direct message"
   - This enables posting tweets and sending DMs

   ![App Permissions](description: Permissions settings showing Read/Write/DM options with checkboxes)

4. **Configure OAuth Settings**
   - Go to "Settings" tab → "Authentication settings"
   - Enable "OAuth 1.0a"
   - Callback URL: `http://localhost:3000/callback` (required but not used)
   - Website URL: Your website or GitHub profile

   ![OAuth Settings](description: OAuth configuration panel showing callback URL field and enable toggle)

## Step 3: Generate API Keys

1. **API Key and Secret**
   - Go to "Keys and tokens" tab
   - Under "Consumer Keys", click "Regenerate" if needed
   - Copy and save securely:
     - **API Key** (Consumer Key)
     - **API Key Secret** (Consumer Secret)

   ![API Keys](description: Keys and tokens page showing masked API key and secret with copy buttons)

2. **Bearer Token**
   - Still on "Keys and tokens" tab
   - Under "Bearer Token", click "Regenerate" if needed
   - Copy and save the **Bearer Token**

   ![Bearer Token](description: Bearer token section with masked token and regenerate button)

3. **Access Token and Secret**
   - Under "Access Token and Secret"
   - Click "Generate" (if not already generated)
   - Copy and save:
     - **Access Token**
     - **Access Token Secret**

   ![Access Tokens](description: Access token section showing generate button and masked token values)

## Step 4: Configure Environment Variables

1. **Edit Environment File**
   ```bash
   nano /root/.openclaw/.env
   ```

2. **Add Twitter Credentials**
   ```bash
   # Twitter API Credentials
   TWITTER_API_KEY=your_consumer_key_here
   TWITTER_API_SECRET=your_consumer_secret_here
   TWITTER_ACCESS_TOKEN=your_access_token_here
   TWITTER_ACCESS_SECRET=your_access_token_secret_here
   TWITTER_BEARER_TOKEN=your_bearer_token_here
   ```

3. **Save and Exit**
   - Press `Ctrl+X`, then `Y`, then `Enter` to save

## Step 5: Test Your Setup

1. **Navigate to Plugin Directory**
   ```bash
   cd /root/.openclaw/workspace/skills/twitter
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Test Authentication**
   ```bash
   ./twitter.sh user your_twitter_username
   ```

   Expected output:
   ```json
   {
     "data": {
       "id": "123456789",
       "name": "Your Name",
       "username": "your_username",
       "created_at": "2020-01-01T00:00:00.000Z",
       "description": "Your bio here...",
       "public_metrics": {
         "followers_count": 100,
         "following_count": 200,
         "tweet_count": 500,
         "listed_count": 5
       },
       "verified": false
     }
   }
   ```

4. **Test Posting (Optional)**
   ```bash
   ./twitter.sh post "Testing my OpenClaw Twitter integration! 🤖"
   ```

## Step 6: Security Best Practices

1. **Protect Your Credentials**
   - Never commit API keys to version control
   - Use environment variables for all credentials
   - Regularly rotate your tokens (monthly recommended)

2. **Monitor API Usage**
   - Check your Twitter Developer dashboard regularly
   - Monitor for unexpected API calls
   - Set up alerts for rate limit violations

3. **App Security**
   - Keep your app permissions minimal (only what you need)
   - Regularly audit connected apps in your Twitter settings
   - Use strong, unique passwords for your developer account

## Troubleshooting

### Common Issues

**"Invalid credentials" error**:
- Double-check all 5 environment variables are set correctly
- Ensure no extra spaces or quotes in the .env file
- Verify API keys haven't expired

**"App not authorized" error**:
- Check that OAuth 1.0a is enabled in your app settings
- Verify app permissions include the actions you're trying to perform
- Regenerate access tokens if needed

**"Forbidden" or "Authentication failed" errors**:
- Ensure your Twitter account is verified (email/phone)
- Check that your developer application is approved
- Verify you're using the correct API endpoints

**Rate limit errors**:
- Wait for the rate limit window to reset
- Reduce the frequency of API calls
- Use bearer token for read-only operations when possible

### Getting Help

1. **Twitter Developer Community**
   - [https://twittercommunity.com](https://twittercommunity.com)
   - Active forums with Twitter staff responses

2. **API Documentation**
   - [https://developer.twitter.com/en/docs](https://developer.twitter.com/en/docs)
   - Comprehensive API reference and guides

3. **Status Page**
   - [https://api.twitterstat.us](https://api.twitterstat.us)
   - Check for Twitter API outages or issues

### Advanced Configuration

**Elevated Access (Optional)**:
- For advanced analytics and higher rate limits
- Apply through the Developer Portal
- Requires additional approval process
- Enables access to:
  - Tweet impressions data
  - Higher search result limits
  - Recent tweet search (7 days vs 1 day)

**Environment-Specific Setup**:
```bash
# Development
TWITTER_API_KEY=dev_consumer_key
TWITTER_API_SECRET=dev_consumer_secret

# Production  
TWITTER_API_KEY=prod_consumer_key
TWITTER_API_SECRET=prod_consumer_secret
```

**Multiple Account Management**:
```bash
# Account 1
TWITTER_API_KEY_1=account1_key
TWITTER_ACCESS_TOKEN_1=account1_token

# Account 2  
TWITTER_API_KEY_2=account2_key
TWITTER_ACCESS_TOKEN_2=account2_token
```

## Next Steps

Once setup is complete:
1. Read the [README.md](./README.md) for usage examples
2. Check the [SKILL.md](./SKILL.md) for OpenClaw integration
3. Start with simple commands like `user` and `search`
4. Build up to automated posting and engagement workflows

Your Twitter CLI is now ready for use with OpenClaw! 🚀