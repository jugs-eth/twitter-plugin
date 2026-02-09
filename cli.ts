#!/usr/bin/env node

import { config } from 'dotenv';
config({ path: '/root/.openclaw/.env' });
import axios from 'axios';
import OAuth from 'oauth-1.0a';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

// Configuration
const CONFIG = {
  API_V2_BASE: 'https://api.twitter.com/2',
  API_V1_BASE: 'https://api.twitter.com/1.1',
  UPLOAD_BASE: 'https://upload.twitter.com/1.1',
  OAUTH_BASE: 'https://api.twitter.com/oauth',
  SCHEDULE_FILE: path.join(__dirname, 'scheduled_tweets.json'),
};

interface ScheduledTweet {
  id: string;
  date: string;
  text: string;
  media_ids?: string[];
  reply_to?: string;
  created_at: string;
}

class TwitterCLI {
  private oauth: OAuth;
  private credentials: {
    key: string;
    secret: string;
  };
  private token: {
    key: string;
    secret: string;
  };
  private bearerToken: string;

  constructor() {
    const apiKey = process.env.TWITTER_API_KEY;
    const apiSecret = process.env.TWITTER_API_SECRET;
    const accessToken = process.env.TWITTER_ACCESS_TOKEN;
    const accessSecret = process.env.TWITTER_ACCESS_SECRET;
    const bearerToken = process.env.TWITTER_BEARER_TOKEN;

    if (!apiKey || !apiSecret || !accessToken || !accessSecret || !bearerToken) {
      throw new Error('Missing required Twitter API credentials in environment variables');
    }

    this.oauth = OAuth({
      consumer: { key: apiKey, secret: apiSecret },
      signature_method: 'HMAC-SHA1',
      hash_function(base_string: string, key: string) {
        return crypto.createHmac('sha1', key).update(base_string).digest('base64');
      },
    });

    this.credentials = { key: apiKey, secret: apiSecret };
    this.token = { key: accessToken, secret: accessSecret };
    this.bearerToken = bearerToken;
  }

  private async makeOAuthRequest(method: string, url: string, data?: any): Promise<any> {
    const request = {
      url,
      method,
      data,
    };

    const authHeader = this.oauth.toHeader(this.oauth.authorize(request, this.token));

    try {
      const response = await axios({
        method,
        url,
        data,
        headers: {
          Authorization: authHeader.Authorization,
          'Content-Type': 'application/json',
        },
      });
      return response.data;
    } catch (error: any) {
      throw new Error(`Twitter API error: ${error.response?.data?.detail || error.message}`);
    }
  }

  private async makeBearerRequest(method: string, url: string, params?: any): Promise<any> {
    try {
      const response = await axios({
        method,
        url,
        params,
        headers: {
          Authorization: `Bearer ${this.bearerToken}`,
        },
      });
      return response.data;
    } catch (error: any) {
      throw new Error(`Twitter API error: ${error.response?.data?.detail || error.message}`);
    }
  }

  async post(text: string, mediaUrl?: string): Promise<any> {
    let mediaIds: string[] = [];
    
    if (mediaUrl) {
      const uploadResult = await this.uploadMedia(mediaUrl);
      mediaIds = [uploadResult.media_id_string];
    }

    const data: any = { text };
    if (mediaIds.length > 0) {
      data.media = { media_ids: mediaIds };
    }

    return await this.makeOAuthRequest('POST', `${CONFIG.API_V2_BASE}/tweets`, data);
  }

  async thread(tweets: string[]): Promise<any> {
    const results = [];
    let replyToId: string | undefined;

    for (const tweetText of tweets) {
      const data: any = { text: tweetText };
      if (replyToId) {
        data.reply = { in_reply_to_tweet_id: replyToId };
      }

      const result = await this.makeOAuthRequest('POST', `${CONFIG.API_V2_BASE}/tweets`, data);
      results.push(result);
      replyToId = result.data.id;
    }

    return { thread: results };
  }

  async reply(tweetId: string, text: string): Promise<any> {
    const data = {
      text,
      reply: { in_reply_to_tweet_id: tweetId },
    };

    return await this.makeOAuthRequest('POST', `${CONFIG.API_V2_BASE}/tweets`, data);
  }

  async quote(tweetId: string, text: string): Promise<any> {
    const data = {
      text,
      quote_tweet_id: tweetId,
    };

    return await this.makeOAuthRequest('POST', `${CONFIG.API_V2_BASE}/tweets`, data);
  }

  async retweet(tweetId: string): Promise<any> {
    return await this.makeOAuthRequest('POST', `${CONFIG.API_V2_BASE}/users/me/retweets`, {
      tweet_id: tweetId,
    });
  }

  async like(tweetId: string): Promise<any> {
    return await this.makeOAuthRequest('POST', `${CONFIG.API_V2_BASE}/users/me/likes`, {
      tweet_id: tweetId,
    });
  }

  async unlike(tweetId: string): Promise<any> {
    return await this.makeOAuthRequest('DELETE', `${CONFIG.API_V2_BASE}/users/me/likes/${tweetId}`);
  }

  async delete(tweetId: string): Promise<any> {
    return await this.makeOAuthRequest('DELETE', `${CONFIG.API_V2_BASE}/tweets/${tweetId}`);
  }

  async search(query: string, count: number = 10): Promise<any> {
    const params = {
      query,
      max_results: Math.min(count, 100),
      'tweet.fields': 'created_at,author_id,public_metrics,context_annotations',
      'user.fields': 'username,name,verified',
      expansions: 'author_id',
    };

    return await this.makeBearerRequest('GET', `${CONFIG.API_V2_BASE}/tweets/search/recent`, params);
  }

  async timeline(count: number = 10): Promise<any> {
    const params = {
      max_results: Math.min(count, 100),
      'tweet.fields': 'created_at,public_metrics,context_annotations',
      expansions: 'author_id',
      'user.fields': 'username,name,verified',
    };

    return await this.makeBearerRequest('GET', `${CONFIG.API_V2_BASE}/users/me/tweets`, params);
  }

  async mentions(count: number = 10): Promise<any> {
    const params = {
      max_results: Math.min(count, 100),
      'tweet.fields': 'created_at,author_id,public_metrics,context_annotations',
      'user.fields': 'username,name,verified',
      expansions: 'author_id',
    };

    return await this.makeBearerRequest('GET', `${CONFIG.API_V2_BASE}/users/me/mentions`, params);
  }

  async user(username: string): Promise<any> {
    const params = {
      'user.fields': 'created_at,description,public_metrics,verified',
    };

    return await this.makeBearerRequest('GET', `${CONFIG.API_V2_BASE}/users/by/username/${username}`, params);
  }

  async followers(username: string, count: number = 10): Promise<any> {
    // First get user ID
    const userResult = await this.user(username);
    const userId = userResult.data.id;

    const params = {
      max_results: Math.min(count, 100),
      'user.fields': 'username,name,description,public_metrics,verified',
    };

    return await this.makeBearerRequest('GET', `${CONFIG.API_V2_BASE}/users/${userId}/followers`, params);
  }

  async following(username: string, count: number = 10): Promise<any> {
    // First get user ID
    const userResult = await this.user(username);
    const userId = userResult.data.id;

    const params = {
      max_results: Math.min(count, 100),
      'user.fields': 'username,name,description,public_metrics,verified',
    };

    return await this.makeBearerRequest('GET', `${CONFIG.API_V2_BASE}/users/${userId}/following`, params);
  }

  async schedule(date: string, text: string): Promise<any> {
    const scheduleId = crypto.randomBytes(16).toString('hex');
    const scheduledTweet: ScheduledTweet = {
      id: scheduleId,
      date,
      text,
      created_at: new Date().toISOString(),
    };

    // Load existing scheduled tweets or create empty array
    let scheduledTweets: ScheduledTweet[] = [];
    if (fs.existsSync(CONFIG.SCHEDULE_FILE)) {
      const fileContent = fs.readFileSync(CONFIG.SCHEDULE_FILE, 'utf8');
      scheduledTweets = JSON.parse(fileContent);
    }

    scheduledTweets.push(scheduledTweet);
    fs.writeFileSync(CONFIG.SCHEDULE_FILE, JSON.stringify(scheduledTweets, null, 2));

    return {
      message: 'Tweet scheduled successfully',
      schedule_id: scheduleId,
      scheduled_for: date,
      text: text,
      file_location: CONFIG.SCHEDULE_FILE,
    };
  }

  async uploadMedia(mediaUrl: string): Promise<any> {
    // Download media first
    const response = await axios.get(mediaUrl, { responseType: 'arraybuffer' });
    const buffer = Buffer.from(response.data);
    const base64Data = buffer.toString('base64');

    const uploadData = {
      media_data: base64Data,
    };

    return await this.makeOAuthRequest('POST', `${CONFIG.UPLOAD_BASE}/media/upload.json`, uploadData);
  }

  async sendDM(username: string, text: string): Promise<any> {
    // First get user ID
    const userResult = await this.user(username);
    const userId = userResult.data.id;

    const data = {
      dm_conversation_id: `${userId}-me`,
      text,
      media_id: undefined, // Can be extended for media DMs
    };

    return await this.makeOAuthRequest('POST', `${CONFIG.API_V2_BASE}/dm_conversations/with/${userId}/messages`, data);
  }

  async listDMs(count: number = 10): Promise<any> {
    const params = {
      max_results: Math.min(count, 100),
      'dm_event.fields': 'created_at,sender_id,text,referenced_tweet',
      'user.fields': 'username,name',
      expansions: 'sender_id,referenced_tweet.id',
    };

    return await this.makeBearerRequest('GET', `${CONFIG.API_V2_BASE}/dm_events`, params);
  }

  async analytics(tweetId: string): Promise<any> {
    // Note: This requires Twitter API v2 with elevated access
    const params = {
      'tweet.fields': 'public_metrics,non_public_metrics,organic_metrics,promoted_metrics',
    };

    try {
      return await this.makeBearerRequest('GET', `${CONFIG.API_V2_BASE}/tweets/${tweetId}`, params);
    } catch (error: any) {
      // Fallback to public metrics only
      const params = {
        'tweet.fields': 'public_metrics',
      };
      return await this.makeBearerRequest('GET', `${CONFIG.API_V2_BASE}/tweets/${tweetId}`, params);
    }
  }
}

async function main() {
  try {
    const args = process.argv.slice(2);
    const command = args[0];

    if (!command) {
      throw new Error('No command specified. Use: post, thread, reply, quote, retweet, like, unlike, delete, search, timeline, mentions, user, followers, following, schedule, media-upload, dm-send, dm-list, analytics');
    }

    const cli = new TwitterCLI();
    let result: any;

    switch (command) {
      case 'post':
        if (args.length < 2) throw new Error('Usage: post <text> [media_url]');
        result = await cli.post(args[1], args[2]);
        break;

      case 'thread':
        if (args.length < 2) throw new Error('Usage: thread <tweet1> <tweet2> [tweet3...]');
        result = await cli.thread(args.slice(1));
        break;

      case 'reply':
        if (args.length < 3) throw new Error('Usage: reply <tweet_id> <text>');
        result = await cli.reply(args[1], args[2]);
        break;

      case 'quote':
        if (args.length < 3) throw new Error('Usage: quote <tweet_id> <text>');
        result = await cli.quote(args[1], args[2]);
        break;

      case 'retweet':
        if (args.length < 2) throw new Error('Usage: retweet <tweet_id>');
        result = await cli.retweet(args[1]);
        break;

      case 'like':
        if (args.length < 2) throw new Error('Usage: like <tweet_id>');
        result = await cli.like(args[1]);
        break;

      case 'unlike':
        if (args.length < 2) throw new Error('Usage: unlike <tweet_id>');
        result = await cli.unlike(args[1]);
        break;

      case 'delete':
        if (args.length < 2) throw new Error('Usage: delete <tweet_id>');
        result = await cli.delete(args[1]);
        break;

      case 'search':
        if (args.length < 2) throw new Error('Usage: search <query> [count]');
        const searchCount = args[2] ? parseInt(args[2]) : 10;
        result = await cli.search(args[1], searchCount);
        break;

      case 'timeline':
        const timelineCount = args[1] ? parseInt(args[1]) : 10;
        result = await cli.timeline(timelineCount);
        break;

      case 'mentions':
        const mentionsCount = args[1] ? parseInt(args[1]) : 10;
        result = await cli.mentions(mentionsCount);
        break;

      case 'user':
        if (args.length < 2) throw new Error('Usage: user <username>');
        result = await cli.user(args[1]);
        break;

      case 'followers':
        if (args.length < 2) throw new Error('Usage: followers <username> [count]');
        const followersCount = args[2] ? parseInt(args[2]) : 10;
        result = await cli.followers(args[1], followersCount);
        break;

      case 'following':
        if (args.length < 2) throw new Error('Usage: following <username> [count]');
        const followingCount = args[2] ? parseInt(args[2]) : 10;
        result = await cli.following(args[1], followingCount);
        break;

      case 'schedule':
        if (args.length < 3) throw new Error('Usage: schedule <date> <text>');
        result = await cli.schedule(args[1], args[2]);
        break;

      case 'media-upload':
        if (args.length < 2) throw new Error('Usage: media-upload <media_url>');
        result = await cli.uploadMedia(args[1]);
        break;

      case 'dm-send':
        if (args.length < 3) throw new Error('Usage: dm-send <username> <text>');
        result = await cli.sendDM(args[1], args[2]);
        break;

      case 'dm-list':
        const dmCount = args[1] ? parseInt(args[1]) : 10;
        result = await cli.listDMs(dmCount);
        break;

      case 'analytics':
        if (args.length < 2) throw new Error('Usage: analytics <tweet_id>');
        result = await cli.analytics(args[1]);
        break;

      default:
        throw new Error(`Unknown command: ${command}`);
    }

    console.log(JSON.stringify(result, null, 2));
  } catch (error: any) {
    console.error(JSON.stringify({ error: error.message || error.toString() }, null, 2));
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch((error: any) => {
    console.error(JSON.stringify({ error: error.message || error.toString() }, null, 2));
    process.exit(1);
  });
}

export { TwitterCLI };