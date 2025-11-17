# AWS Deployment Guide

## Instance Details
- **IP Address**: 54.206.47.237
- **Region**: ap-southeast-2 (Sydney)
- **OS**: Ubuntu 24.04
- **Type**: t3.micro

## Step 1: Configure Security Group

1. Go to AWS Console → EC2 → Security Groups
2. Find your instance's security group
3. Add Inbound Rule:
   - Type: Custom TCP
   - Port: 3000
   - Source: 0.0.0.0/0 (or your specific IP)
   - Description: Twitter Monitor App

## Step 2: Upload Files to EC2

### Option A: Using SCP (Recommended)
```powershell
# From your local machine (PowerShell)
scp -i "klout-workflow-key.pem" -r "c:\Users\imkry\Documents\OnlyCex Tweets" ubuntu@54.206.47.237:/home/ubuntu/OnlyCex-Tweets
```

### Option B: Using Git
```bash
# SSH into your instance first
ssh -i "klout-workflow-key.pem" ubuntu@54.206.47.237

# Then on the instance
cd /home/ubuntu
git init OnlyCex-Tweets
cd OnlyCex-Tweets
# Then push your code to git and pull it
```

### Option C: Manual Upload via SFTP
Use FileZilla or WinSCP:
- Host: 54.206.47.237
- Username: ubuntu
- Key file: klout-workflow-key.pem
- Upload to: /home/ubuntu/OnlyCex-Tweets

## Step 3: Deploy on EC2

```bash
# SSH into your instance
ssh -i "klout-workflow-key.pem" ubuntu@54.206.47.237

# Navigate to the uploaded directory
cd /home/ubuntu/OnlyCex-Tweets

# Make deployment script executable
chmod +x deploy.sh

# Run deployment script
./deploy.sh
```

## Step 4: Access Your Application

Open in browser: http://54.206.47.237:3000

## Optional: Setup Domain with Nginx

If you want to use a domain name and HTTPS:

```bash
# Install Nginx
sudo apt-get install nginx

# Create Nginx configuration
sudo nano /etc/nginx/sites-available/onlycex-tweets
```

Add this configuration:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site:
```bash
sudo ln -s /etc/nginx/sites-available/onlycex-tweets /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## Useful PM2 Commands

```bash
pm2 status                    # Check status
pm2 logs onlycex-tweets       # View logs
pm2 restart onlycex-tweets    # Restart app
pm2 stop onlycex-tweets       # Stop app
pm2 delete onlycex-tweets     # Remove from PM2
pm2 monit                     # Monitor resources
```

## Troubleshooting

### Check if Node is running:
```bash
pm2 status
```

### View logs:
```bash
pm2 logs onlycex-tweets --lines 100
```

### Check if port 3000 is listening:
```bash
sudo netstat -tulpn | grep 3000
```

### Test API locally on server:
```bash
curl http://localhost:3000/api/health
```

## Security Notes

1. Your API key is in `.env` file - keep it secure
2. Consider adding IP whitelist in Security Group
3. For production, use HTTPS with SSL certificate (Let's Encrypt)
4. Regularly update packages: `sudo apt-get update && sudo apt-get upgrade`

## Estimated Costs

- t3.micro instance: ~$7.5/month (with some free tier usage)
- Data transfer: Minimal for this use case
- Total: ~$7-10/month
