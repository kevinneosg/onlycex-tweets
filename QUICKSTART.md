# 🚀 Quick Start Guide

## Setup (One-Time)

1. **Install Node.js** (if needed)
   - Download: https://nodejs.org/
   - Install the LTS version

2. **Install Dependencies**
   ```powershell
   npm install
   ```

## Running the Monitor

1. **Start the Server**
   ```powershell
   npm start
   ```

2. **Open Your Browser**
   - Go to: http://localhost:3000/index.html

3. **Add Twitter Usernames**
   - Enter usernames (one per line, no @ symbol)
   - Example:
     ```
     elonmusk
     vitalikbuterin
     cz_binance
     ```

4. **Start Monitoring**
   - Click "Save Configuration"
   - Click "Start Monitoring"
   - Watch tweets appear!

## That's It! 🎉

Your API key is already configured in `.env` file.
The server handles all API calls automatically.

## Stop the Server

Press `Ctrl + C` in the terminal/PowerShell window

## Common Commands

```powershell
# Start server
npm start

# Install dependencies (first time only)
npm install

# Check if server is running
# Open: http://localhost:3000/api/health
```

## Need Help?

See `README.md` for detailed documentation and troubleshooting.
