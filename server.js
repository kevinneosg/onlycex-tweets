const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = 3000;

// Enable CORS for all origins
app.use(cors());
app.use(express.json());

// Serve static files (your HTML page)
app.use(express.static(__dirname));

console.log('✅ Middlewares loaded');

function isServiceDiscontinued(error) {
    return error.response?.status === 410 && error.response.data?.code === 'service_discontinued';
}

// API proxy endpoint
app.get('/api/twitter/timeline/:username', async (req, res) => {
    const { username } = req.params;
    const { count = 1 } = req.query;
    const apiKey = process.env.TWITTERAPIIO_API_KEY;

    console.log(`📡 Request for @${username}`);

    if (!apiKey) {
        console.log('❌ No API key found');
        return res.status(500).json({ 
            error: 'API key not configured',
            message: 'Please check your .env file'
        });
    }

    try {
        // Try different API endpoints that TwitterAPI.io might use
        let response;
        
        // Method 1: Try Advanced Search API (correct endpoint per TwitterAPI.io docs)
        const query = `from:${username} include:nativeretweets`;
        console.log(`Method 1: Trying /twitter/tweet/advanced_search with query: ${query}`);
        try {
            response = await axios.get(
                `https://api.twitterapi.io/twitter/tweet/advanced_search`,
                {
                    params: { 
                        query: query,
                        queryType: 'Latest'
                    },
                    headers: {
                        'X-API-Key': apiKey
                    },
                    timeout: 10000
                }
            );
            console.log(`✅ Method 1 success for @${username}`);
            console.log(`Response structure:`, JSON.stringify(response.data, null, 2).substring(0, 1000));
        } catch (err) {
            console.log(`❌ Method 1 failed: ${err.response?.status || err.message}`);
            if (isServiceDiscontinued(err)) throw err;
            
            // Method 2: Try search endpoint as fallback
            console.log(`Method 2: Trying /twitter/search for @${username}`);
            try {
                response = await axios.get(
                    `https://api.twitterapi.io/twitter/search`,
                    {
                        params: { 
                            query: `from:${username}`,
                            count: count
                        },
                        headers: {
                            'x-api-key': apiKey
                        },
                        timeout: 10000
                    }
                );
                console.log(`✅ Method 2 success for @${username}`);
            } catch (err2) {
                console.log(`❌ Method 2 failed: ${err2.response?.status || err2.message}`);
                if (isServiceDiscontinued(err2)) throw err2;
                
                // Method 3: Try v2 endpoint
                console.log(`Method 3: Trying /v2/tweets/search/recent for @${username}`);
                response = await axios.get(
                    `https://api.twitterapi.io/v2/tweets/search/recent`,
                    {
                        params: { 
                            query: `from:${username}`,
                            max_results: count
                        },
                        headers: {
                            'x-api-key': apiKey
                        },
                        timeout: 10000
                    }
                );
                console.log(`✅ Method 3 success for @${username}`);
            }
        }

        console.log(`✅ Sending response for @${username}`);
        res.json(response.data);
    } catch (error) {
        console.error(`Error fetching tweets for @${username}:`, error.response?.status, error.response?.data || error.message);
        
        if (error.response) {
            res.status(error.response.status).json({
                error: error.response.statusText,
                message: error.response.data?.message || error.response.data?.error || 'Failed to fetch tweets',
                details: error.response.data
            });
        } else {
            res.status(500).json({
                error: 'Request failed',
                message: error.message
            });
        }
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        message: 'Twitter Monitor API Server is running',
        apiKeyConfigured: !!process.env.TWITTERAPIIO_API_KEY,
        apiKeyPrefix: process.env.TWITTERAPIIO_API_KEY ? process.env.TWITTERAPIIO_API_KEY.substring(0, 10) + '...' : 'None'
    });
});

// Direct test endpoint - makes raw request to TwitterAPI.io
app.get('/api/rawtest/:username', async (req, res) => {
    const { username } = req.params;
    const apiKey = process.env.TWITTERAPIIO_API_KEY;
    
    console.log(`\n🔍 Raw API Test for @${username}`);
    console.log(`API Key: ${apiKey?.substring(0, 15)}...`);
    
    try {
        const url = `https://api.twitterapi.io/twitter/user/timeline/${username}`;
        console.log(`URL: ${url}?count=1`);
        
        const response = await axios.get(url, {
            params: { count: 1 },
            headers: { 
                'x-api-key': apiKey,
                'Accept': 'application/json'
            },
            timeout: 15000
        });
        
        console.log(`✅ Status: ${response.status}`);
        console.log(`Response:`, JSON.stringify(response.data, null, 2));
        res.json(response.data);
        
    } catch (error) {
        console.log(`❌ Error: ${error.response?.status || error.message}`);
        console.log(`Error data:`, error.response?.data);
        console.log(`Error headers:`, error.response?.headers);
        res.status(error.response?.status || 500).json({
            error: error.message,
            status: error.response?.status,
            data: error.response?.data,
            headers: error.response?.headers
        });
    }
});

// Test endpoint to check API connection
app.get('/api/test/:username', async (req, res) => {
    const { username } = req.params;
    const apiKey = process.env.TWITTERAPIIO_API_KEY;
    
    const testResults = [];
    
    // Test Method 1: user/tweets
    try {
        const r1 = await axios.get(`https://api.twitterapi.io/twitter/user/tweets`, {
            params: { username, max_results: 1 },
            headers: { 'x-api-key': apiKey }
        });
        testResults.push({ method: 'user/tweets', status: 'success', data: r1.data });
    } catch (e) {
        testResults.push({ method: 'user/tweets', status: 'failed', error: e.response?.status, message: e.response?.data });
    }
    
    // Test Method 2: search
    try {
        const r2 = await axios.get(`https://api.twitterapi.io/twitter/search`, {
            params: { query: `from:${username}`, count: 1 },
            headers: { 'x-api-key': apiKey }
        });
        testResults.push({ method: 'search', status: 'success', data: r2.data });
    } catch (e) {
        testResults.push({ method: 'search', status: 'failed', error: e.response?.status, message: e.response?.data });
    }
    
    // Test Method 3: user/timeline (original)
    try {
        const r3 = await axios.get(`https://api.twitterapi.io/twitter/user/timeline/${username}`, {
            params: { count: 1 },
            headers: { 'x-api-key': apiKey }
        });
        testResults.push({ method: 'user/timeline', status: 'success', data: r3.data });
    } catch (e) {
        testResults.push({ method: 'user/timeline', status: 'failed', error: e.response?.status, message: e.response?.data });
    }
    
    res.json({ username, testResults });
});

app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════╗
║  🐦 Twitter Monitor Server Running                     ║
║                                                        ║
║  🌐 Server: http://localhost:${PORT}                       ║
║  📱 Open: http://localhost:${PORT}/index.html              ║
║  ✅ API Key: ${process.env.TWITTERAPIIO_API_KEY ? 'Configured' : 'Missing'}                        ║
║                                                        ║
║  Press Ctrl+C to stop the server                      ║
╚════════════════════════════════════════════════════════╝
    `);
});
