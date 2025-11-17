# OnlyCex Tweets - Twitter Monitor 🐦

A real-time Twitter monitoring dashboard for tracking tweets from cryptocurrency projects and other accounts.

## 📋 Overview

Monitor up to 50 Twitter accounts simultaneously with auto-refresh, beautiful UI, and preset cryptocurrency project lists.

## 🌟 Features

### 1. Continuous Monitoring
- ✅ Tracks up to 50 Twitter profiles simultaneously
- ✅ Auto-refreshes at your specified interval (default: 5 minutes)
- ✅ Visual indicators for new tweets with pulsing animation
- ✅ Shows real-time status and metrics
- ✅ Smart detection of new tweets since last check

### 2. One-Click Opening
- ✅ Large "Open All Latest Tweets" button
- ✅ Opens each profile's latest tweet in a new browser tab
- ✅ Confirmation prompt to prevent accidental clicks

### 3. Additional Features
- ✅ Auto-loads API key from configuration
- ✅ Saves your settings (API key, usernames, refresh interval) to browser storage
- ✅ Beautiful visual cards showing tweet previews, avatars, and timestamps
- ✅ "NEW" badges for tweets that appeared since last check
- ✅ Error handling for failed API calls
- ✅ Responsive grid layout that adapts to any screen size
- ✅ Keyboard shortcuts (Ctrl+Enter to start, Escape to stop)
- ✅ Sorted by newest tweets first

## 🚀 Quick Start

### Step 1: Install Node.js (if not already installed)
Download from: https://nodejs.org/ (LTS version recommended)

### Step 2: Install Dependencies
Open PowerShell/Terminal in the project folder and run:
```powershell
npm install
```

### Step 3: Start the Server
```powershell
npm start
```

You should see:
```
╔════════════════════════════════════════════════════════╗
║  🐦 Twitter Monitor Server Running                     ║
║                                                        ║
║  🌐 Server: http://localhost:3000                      ║
║  📱 Open: http://localhost:3000/index.html             ║
║  ✅ API Key: Configured                                ║
╚════════════════════════════════════════════════════════╝
```

### Step 4: Open the Website
Visit: **http://localhost:3000/index.html**

### Step 5: Add Twitter Usernames
Enter Twitter usernames you want to monitor (one per line, without the @ symbol):
```
elonmusk
vitalikbuterin
cz_binance
justinsuntron
```

### Step 6: Configure Refresh Interval
- Default: 300 seconds (5 minutes)
- Minimum: 60 seconds (to respect API rate limits)
- Maximum: 3600 seconds (1 hour)

### Step 7: Start Monitoring
1. Click "💾 Save Configuration"
2. Click "▶️ Start Monitoring"
3. Watch the tweets appear in real-time!

### Step 8: Open All Tweets
Once tweets are loaded, click the big "🚀 Open All Latest Tweets in New Tabs" button to open all tweets at once.

## ⌨️ Keyboard Shortcuts

- **Ctrl/Cmd + Enter**: Start monitoring
- **Escape**: Stop monitoring

## 📊 Dashboard Metrics

The info panel shows:
- **Profiles Monitored**: Total number of Twitter accounts being tracked
- **Latest Tweets Found**: Number of tweets successfully fetched
- **Last Updated**: Timestamp of the last refresh

## 🎨 Visual Features

- **🆕 NEW Badge**: Appears on tweets that are new since last check
- **Pulsing Animation**: New tweet cards pulse with a green glow
- **Color-Coded Status**: 
  - ⚪ Not Running (grey)
  - 🟢 Monitoring Active (green)
- **Hover Effects**: Cards lift and highlight on hover
- **Responsive Grid**: Automatically adjusts to screen size

## 🔧 Technical Details

### API Information
- **Service**: TwitterAPI.io
- **Endpoint**: User timeline API
- **Rate Limit**: 100 tweets per day per project
- **Documentation**: https://twitterapi.io/docs

### Browser Storage
The bot stores the following in `localStorage`:
- API Key
- Username list
- Refresh interval
- Previous tweet IDs (for "new" detection)

### Data Persistence
Your configuration persists between browser sessions. Close and reopen the page anytime!

## 📁 Project Structure

```
OnlyCex Tweets/
├── index.html          # Frontend - Twitter monitoring dashboard
├── server.js           # Backend - Node.js API proxy server
├── package.json        # Node.js dependencies
├── .env                # Environment configuration (API key auto-loaded)
├── profile-monitor.js  # Original monitoring service (reference)
└── README.md           # This documentation
```

## 🔧 How It Works

1. **Browser → Node.js Server**: Your browser sends requests to the local server
2. **Server → TwitterAPI.io**: The server forwards requests with your API key
3. **Server → Browser**: The server returns tweet data (bypassing CORS)

This architecture solves the CORS problem while keeping your API key secure in the `.env` file.

## 🛠️ Customization

### Change Refresh Interval
Adjust the "Refresh Interval" field. Recommended ranges:
- **Fast**: 60-120 seconds (frequent updates, uses more API calls)
- **Normal**: 300 seconds (balanced)
- **Slow**: 600-3600 seconds (conserve API quota)

### Add More Profiles
Just add more usernames to the textarea (one per line). Up to 50 profiles supported.

### Change API Key
If you need to use a different API key:
1. Enter new key in the API Key field
2. Click "💾 Save Configuration"

## 🐛 Troubleshooting

### "Server not running" warning?
**Solution:** Run `npm start` in the project folder first!

### CORS errors in console?
**Solution:** Make sure you're accessing via `http://localhost:3000/index.html`, not by opening the file directly

### Port 3000 already in use?
**Solution:** Change the PORT in `server.js` (line 7):
```javascript
const PORT = 3001; // or any other available port
```

### No tweets appearing?
- Check that usernames are correct (no @ symbol needed)
- Verify server shows "✅ API Key: Configured"
- Check browser console (F12) and server terminal for errors

### API errors?
- You may have hit the rate limit (100 tweets/day)
- Wait a few hours and try again
- Consider increasing the refresh interval

### Monitoring not starting?
- Ensure server is running (`npm start`)
- Ensure usernames are filled in
- Try clicking "💾 Save Configuration" first
- Check server terminal for error messages

## 📝 Notes

- Requires Node.js server to bypass CORS restrictions
- API key is securely stored in `.env` file (server-side only)
- Tweet data is stored locally in your browser
- Server must be running for the website to fetch new tweets
- Compatible with all modern browsers

## 🎯 Best Practices

1. **Start with fewer profiles**: Test with 5-10 usernames first
2. **Use appropriate intervals**: Don't set refresh too low (respect API limits)
3. **Save frequently**: Click "💾 Save Configuration" after making changes
4. **Monitor responsibly**: Don't spam the "Open All" button repeatedly

## 🔒 Privacy & Security

- Your API key is stored securely in `.env` file (never sent to browser)
- Server runs locally on your machine (localhost only)
- No data is sent to external servers except TwitterAPI.io
- All tweet data stays on your machine
- CORS-safe architecture protects your API key

## 📞 Support

Need help? Check these resources:
- TwitterAPI.io Documentation: https://twitterapi.io/docs
- TwitterAPI.io Support: https://twitterapi.io/support

## ✨ Enjoy!

Happy monitoring! 🎉
