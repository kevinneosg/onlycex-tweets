#!/bin/bash
# Deployment script for AWS EC2 Ubuntu instance
# Run this script on your EC2 instance after uploading your files

echo "🚀 Starting deployment..."

# Update system packages
echo "📦 Updating system packages..."
sudo apt-get update

# Install Node.js if not already installed
if ! command -v node &> /dev/null; then
    echo "📥 Installing Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt-get install -y nodejs
else
    echo "✅ Node.js already installed: $(node --version)"
fi

# Install PM2 globally if not already installed
if ! command -v pm2 &> /dev/null; then
    echo "📥 Installing PM2..."
    sudo npm install -g pm2
else
    echo "✅ PM2 already installed"
fi

# Navigate to application directory
cd /home/ubuntu/OnlyCex-Tweets || exit 1

# Install dependencies
echo "📦 Installing npm packages..."
npm install

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    echo "TWITTERAPIIO_API_KEY=new1_a81970fd6d5548a796d66eb92282debf" > .env
    echo "PORT=3000" >> .env
    echo "NODE_ENV=production" >> .env
else
    echo "✅ .env file already exists"
fi

# Stop existing PM2 process if running
pm2 delete onlycex-tweets 2>/dev/null || true

# Start the application with PM2
echo "▶️ Starting application with PM2..."
pm2 start server.js --name onlycex-tweets

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u ubuntu --hp /home/ubuntu

echo ""
echo "✅ Deployment complete!"
echo ""
echo "🌐 Your application is running at:"
echo "   http://54.206.47.237:3000"
echo ""
echo "📋 Useful commands:"
echo "   pm2 status              - Check application status"
echo "   pm2 logs onlycex-tweets - View application logs"
echo "   pm2 restart onlycex-tweets - Restart application"
echo "   pm2 stop onlycex-tweets - Stop application"
echo ""
echo "⚠️ Don't forget to configure Security Group to allow port 3000!"
