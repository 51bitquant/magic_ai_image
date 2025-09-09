# AWS Amplify Deployment Guide for Magic AI Editor

## Prerequisites
- AWS Account
- GitHub/GitLab repository (recommended)
- Node.js 18+ locally

## Environment Variables to Set in Amplify Console

When deploying to AWS Amplify, you'll need to set these environment variables in the Amplify Console:

```
VITE_APP_NAME=Magic AI Editor
VITE_APP_VERSION=1.0.0
```

**Important Note**: This app requires Vertex AI for image generation. Regular Google AI Studio API keys won't work for image generation features.

## Deployment Steps

### Option 1: Deploy from Git Repository (Recommended)

1. **Push to Git Repository**:
   ```bash
   git add .
   git commit -m "Prepare for Amplify deployment"
   git push origin main
   ```

2. **Create Amplify App**:
   - Go to [AWS Amplify Console](https://console.aws.amazon.com/amplify/)
   - Click "New app" → "Host web app"
   - Connect your Git repository
   - Select the repository and branch (usually `main`)

3. **Configure Build Settings**:
   - Amplify should auto-detect the build settings from `amplify.yml`
   - Build command: `npm run build`
   - Base directory: `/` (root)
   - Build output directory: `dist`

4. **Set Environment Variables** (if needed):
   - In Amplify Console → Your App → Environment variables
   - Add any environment variables your app needs

5. **Deploy**:
   - Click "Save and deploy"
   - Wait for deployment to complete

### Option 2: Manual Deploy (ZIP Upload)

1. **Build the project locally**:
   ```bash
   npm run build
   ```

2. **Create ZIP file**:
   - Zip the contents of the `dist` folder
   - Do not zip the `dist` folder itself, zip its contents

3. **Manual Deploy**:
   - Go to Amplify Console
   - Choose "Deploy without Git provider"
   - Upload your ZIP file

## Post-Deployment

1. **Custom Domain** (optional):
   - In Amplify Console → Domain management
   - Add your custom domain

2. **HTTPS**: 
   - Automatically enabled by Amplify

3. **Performance**:
   - Amplify provides CDN distribution automatically
   - Gzip compression enabled by default

## Troubleshooting

- **Build Fails**: Check the build logs in Amplify Console
- **Environment Variables**: Make sure they're set in Amplify Console, not in code
- **Routing Issues**: Add redirects in Amplify Console if needed for SPA routing

## Security Notes

- API keys should be set as environment variables in Amplify Console
- Never commit API keys to your repository
- This app stores API keys in browser localStorage (client-side only)
