import axios from 'axios';

/**
 * Profile Monitoring Service
 * Continuously monitors @KevinNeo20 for new tweets in real-time
 * Auto-updates style profile when new content is detected
 */
class ProfileMonitorService {
  constructor(config, db, profileScraper, aiGenerator, vectorStore, telegramBot) {
    this.config = config;
    this.db = db;
    this.profileScraper = profileScraper;
    this.aiGenerator = aiGenerator;
    this.vectorStore = vectorStore;
    this.telegramBot = telegramBot;

    this.apiKey = config.twitter.apiKey;
    this.baseUrl = 'https://api.twitterapi.io';

    // Monitoring configuration
    this.monitoredUsername = 'KevinNeo20';
    this.checkInterval = 15 * 60 * 1000; // 15 minutes (in milliseconds)
    this.autoUpdateThreshold = 20; // Auto-update style profile after 20 new tweets

    // State
    this.isMonitoring = false;
    this.intervalId = null;
    this.lastCheckTime = null;
    this.newTweetsSinceUpdate = 0;
    this.monitoringStats = {
      totalChecks: 0,
      totalNewTweets: 0,
      lastNewTweetTime: null,
      autoUpdatesTriggered: 0
    };
  }

  /**
   * Initialize the service
   */
  initialize() {
    console.log('✅ Profile Monitor service initialized');

    // Load last check time from database
    this.loadMonitoringState();
  }

  /**
   * Load monitoring state from database
   */
  loadMonitoringState() {
    try {
      const stmt = this.db.db.prepare(`
        SELECT MAX(created_at) as last_tweet_time
        FROM tweets_cache
        WHERE project_id = 0 AND author = ?
      `);

      const result = stmt.get(this.monitoredUsername);

      if (result && result.last_tweet_time) {
        this.lastCheckTime = new Date(result.last_tweet_time);
        console.log(`📊 Last monitored tweet: ${this.lastCheckTime.toISOString()}`);
      } else {
        // Set to 24 hours ago if no tweets exist
        this.lastCheckTime = new Date(Date.now() - 24 * 60 * 60 * 1000);
        console.log(`📊 No previous tweets found, starting from 24h ago`);
      }
    } catch (error) {
      console.error(`❌ Error loading monitoring state: ${error.message}`);
      this.lastCheckTime = new Date(Date.now() - 24 * 60 * 60 * 1000);
    }
  }

  /**
   * Start monitoring
   */
  startMonitoring(interval = null) {
    if (this.isMonitoring) {
      console.log('⚠️  Monitoring already active');
      return {
        success: false,
        message: 'Monitoring is already active'
      };
    }

    if (interval) {
      this.checkInterval = interval * 60 * 1000; // Convert minutes to milliseconds
    }

    this.isMonitoring = true;

    // Perform immediate check
    this.checkForNewTweets();

    // Schedule periodic checks
    this.intervalId = setInterval(() => {
      this.checkForNewTweets();
    }, this.checkInterval);

    const intervalMinutes = this.checkInterval / 60000;
    console.log(`🔄 Profile monitoring started for @${this.monitoredUsername}`);
    console.log(`   Checking every ${intervalMinutes} minutes`);

    return {
      success: true,
      message: `Monitoring started for @${this.monitoredUsername}`,
      checkInterval: intervalMinutes
    };
  }

  /**
   * Stop monitoring
   */
  stopMonitoring() {
    if (!this.isMonitoring) {
      console.log('⚠️  Monitoring not active');
      return {
        success: false,
        message: 'Monitoring is not active'
      };
    }

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.isMonitoring = false;
    console.log(`⏸️  Profile monitoring stopped for @${this.monitoredUsername}`);

    return {
      success: true,
      message: 'Monitoring stopped',
      stats: this.monitoringStats
    };
  }

  /**
   * Check for new tweets using time-based query
   */
  async checkForNewTweets() {
    try {
      this.monitoringStats.totalChecks++;

      const now = new Date();
      const sinceTime = this.lastCheckTime;

      // Format dates for Twitter query (ISO 8601 format)
      const sinceStr = this.formatDateForTwitter(sinceTime);
      const untilStr = this.formatDateForTwitter(now);

      console.log(`\n🔍 Checking for new tweets from @${this.monitoredUsername}...`);
      console.log(`   Time window: ${sinceStr} to ${untilStr}`);

      // Build query with time constraints
      const query = `from:${this.monitoredUsername} since:${sinceStr} until:${untilStr}`;

      const response = await axios.get(`${this.baseUrl}/twitter/tweet/advanced_search`, {
        params: {
          query: query,
          queryType: 'Latest'
        },
        headers: {
          'X-API-Key': this.apiKey
        },
        timeout: 15000
      });

      if (!response.data || !response.data.tweets || response.data.tweets.length === 0) {
        console.log(`✅ No new tweets found (Check #${this.monitoringStats.totalChecks})`);
        this.lastCheckTime = now;
        return {
          newTweets: 0,
          totalChecks: this.monitoringStats.totalChecks
        };
      }

      // Process new tweets
      const newTweets = response.data.tweets.map(tweet => ({
        tweet_id: tweet.id,
        author: this.monitoredUsername,
        content: tweet.text || '',
        likes: tweet.likes || 0,
        retweets: tweet.retweets || 0,
        replies: tweet.replies || 0,
        created_at: tweet.created_at || tweet.created_on || tweet.timestamp || new Date().toISOString(),
        is_reply: tweet.in_reply_to_tweet_id ? true : false,
        is_retweet: tweet.is_retweet || false,
        hashtags: tweet.hashtags || [],
        mentions: tweet.mentions?.map(m => m.username) || []
      }));

      // Filter out retweets and replies
      const originalTweets = newTweets.filter(t => !t.is_retweet && !t.is_reply);

      if (originalTweets.length === 0) {
        console.log(`✅ Found ${newTweets.length} tweets but no original content`);
        this.lastCheckTime = now;
        return {
          newTweets: 0,
          totalTweets: newTweets.length,
          totalChecks: this.monitoringStats.totalChecks
        };
      }

      console.log(`🆕 Found ${originalTweets.length} new original tweets!`);

      // Store new tweets
      await this.storeNewTweets(originalTweets);

      // Update stats
      this.monitoringStats.totalNewTweets += originalTweets.length;
      this.monitoringStats.lastNewTweetTime = now.toISOString();
      this.newTweetsSinceUpdate += originalTweets.length;
      this.lastCheckTime = now;

      // Notify via Telegram
      await this.notifyNewTweets(originalTweets);

      // Check if auto-update threshold reached
      if (this.newTweetsSinceUpdate >= this.autoUpdateThreshold) {
        console.log(`🔄 Auto-update threshold reached (${this.newTweetsSinceUpdate} new tweets)`);
        await this.triggerStyleProfileUpdate();
      }

      return {
        newTweets: originalTweets.length,
        totalNewTweets: this.monitoringStats.totalNewTweets,
        totalChecks: this.monitoringStats.totalChecks
      };

    } catch (error) {
      console.error(`❌ Error checking for new tweets: ${error.message}`);
      if (error.response) {
        console.error(`   Status: ${error.response.status}`);
        console.error(`   Data:`, error.response.data);
      }
      return {
        error: error.message,
        totalChecks: this.monitoringStats.totalChecks
      };
    }
  }

  /**
   * Store new tweets in database and vector store
   */
  async storeNewTweets(tweets) {
    try {
      // Store in SQLite
      this.db.db.exec('PRAGMA foreign_keys = OFF;');

      tweets.forEach(tweet => {
        const stmt = this.db.db.prepare(`
          INSERT OR REPLACE INTO tweets_cache
          (project_id, tweet_id, author, content, likes, retweets, replies, tweet_url, created_at, fetched_at)
          VALUES (0, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
          tweet.tweet_id,
          this.monitoredUsername,
          tweet.content,
          tweet.likes,
          tweet.retweets,
          tweet.replies,
          `https://twitter.com/${this.monitoredUsername}/status/${tweet.tweet_id}`,
          tweet.created_at,
          new Date().toISOString()
        );
      });

      this.db.db.exec('PRAGMA foreign_keys = ON;');
      console.log(`✅ Stored ${tweets.length} new tweets in database`);

      // Store in Pinecone if available
      if (this.vectorStore) {
        await this.vectorStore.storeProfileTweets(this.monitoredUsername, tweets);
        console.log(`✅ Stored ${tweets.length} new tweets in vector database`);
      }
    } catch (error) {
      console.error(`❌ Error storing new tweets: ${error.message}`);
      throw error;
    }
  }

  /**
   * Trigger style profile update
   */
  async triggerStyleProfileUpdate() {
    try {
      console.log(`🤖 Updating @${this.monitoredUsername} style profile...`);

      // Reload style profile in AI generator
      if (this.aiGenerator && this.aiGenerator.loadUserStyleProfile) {
        await this.aiGenerator.loadUserStyleProfile();
        console.log(`✅ Style profile updated successfully`);

        this.monitoringStats.autoUpdatesTriggered++;
        this.newTweetsSinceUpdate = 0;

        // Notify via Telegram
        if (this.telegramBot && this.telegramBot.sendMessageToUser) {
          await this.telegramBot.sendMessageToUser(
            `🔄 *Style Profile Auto-Updated*\n\n` +
            `@${this.monitoredUsername}'s writing style has been refreshed with ${this.autoUpdateThreshold}+ new tweets.\n\n` +
            `✅ AI generator is now using the latest style!`
          );
        }
      }
    } catch (error) {
      console.error(`❌ Error updating style profile: ${error.message}`);
    }
  }

  /**
   * Notify user about new tweets
   */
  async notifyNewTweets(tweets) {
    try {
      if (!this.telegramBot || !this.telegramBot.sendMessageToUser) {
        return;
      }

      const message =
        `📱 *New Tweets Detected*\n\n` +
        `@${this.monitoredUsername} posted ${tweets.length} new tweet${tweets.length > 1 ? 's' : ''}!\n\n` +
        `Latest: "${tweets[0].content.substring(0, 100)}${tweets[0].content.length > 100 ? '...' : ''}"\n\n` +
        `Total new tweets since last update: ${this.newTweetsSinceUpdate}\n` +
        `Auto-update at: ${this.autoUpdateThreshold} tweets`;

      await this.telegramBot.sendMessageToUser(message);
    } catch (error) {
      console.error(`❌ Error sending notification: ${error.message}`);
    }
  }

  /**
   * Get monitoring status
   */
  getStatus() {
    return {
      isMonitoring: this.isMonitoring,
      monitoredUsername: this.monitoredUsername,
      checkInterval: this.checkInterval / 60000, // Convert to minutes
      lastCheckTime: this.lastCheckTime ? this.lastCheckTime.toISOString() : null,
      newTweetsSinceUpdate: this.newTweetsSinceUpdate,
      autoUpdateThreshold: this.autoUpdateThreshold,
      stats: this.monitoringStats
    };
  }

  /**
   * Update configuration
   */
  updateConfig(options) {
    if (options.checkInterval) {
      this.checkInterval = options.checkInterval * 60 * 1000;

      // Restart monitoring if active
      if (this.isMonitoring) {
        this.stopMonitoring();
        this.startMonitoring();
      }
    }

    if (options.autoUpdateThreshold) {
      this.autoUpdateThreshold = options.autoUpdateThreshold;
    }

    console.log(`✅ Monitoring configuration updated`);
    return this.getStatus();
  }

  /**
   * Format date for Twitter API (ISO 8601 without milliseconds)
   */
  formatDateForTwitter(date) {
    return date.toISOString().split('.')[0] + 'Z';
  }

  /**
   * Delay helper
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default ProfileMonitorService;
