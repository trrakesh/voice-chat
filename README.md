# Voice AI Chat Application

A web-based voice conversation application that integrates with AWS Bedrock for AI responses.

## Features

- Voice input through Web Audio API
- Speech-to-text using AWS Transcribe
- AI conversation using AWS Bedrock
- Text-to-speech using AWS Polly
- Real-time audio playback through headset

## Setup

### Local Development
1. Install dependencies: `npm install`
2. Configure AWS credentials: `aws configure`
3. Start server: `npm start`
4. Open http://localhost:3000

### Production Deployment
1. Install SAM CLI: `pip install aws-sam-cli`
2. Deploy: `./deploy.sh prod`
3. Access via the provided Website URL

### Quick Deploy
```bash
sam build && sam deploy --guided
```

## Usage

1. Click "Start Recording" to begin voice input
2. Speak into your headset microphone
3. Click "Stop Recording" to process
4. AI response will appear in chat and play through headset

## AWS Services Required

- AWS Transcribe (speech-to-text)
- AWS Bedrock (AI model)
- AWS Polly (text-to-speech)
- S3 (temporary audio storage)

## Browser Requirements

- Modern browser with Web Audio API support
- HTTPS required for microphone access (use localhost for development)