# Voice AI Chat Application

Enterprise-grade voice conversation application with AWS Bedrock integration.

## Architecture

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Web App   │───▶│ API Gateway │───▶│   Lambda    │
│  (S3/CDN)   │    │             │    │ Processor   │
└─────────────┘    └─────────────┘    └─────────────┘
                                             │
                   ┌─────────────┐    ┌─────────────┐
                   │  Transcribe │◀───┤     S3      │
                   └─────────────┘    │   Audio     │
                                      └─────────────┘
                   ┌─────────────┐           │
                   │   Bedrock   │◀──────────┘
                   └─────────────┘
                           │
                   ┌─────────────┐
                   │    Polly    │
                   └─────────────┘
```

## Project Structure

```
voice-ai-chat/
├── web/                    # Frontend application
│   ├── index.html         # Main HTML file
│   ├── styles.css         # Styling
│   └── app.js            # JavaScript logic
├── lambda/                # Backend functions
│   └── voice-processor/   # Voice processing Lambda
│       ├── index.js      # Handler function
│       └── package.json  # Dependencies
├── infrastructure/        # AWS resources
│   └── template.yaml     # SAM template
├── scripts/              # Deployment scripts
│   └── deploy.sh        # Main deployment script
└── docs/                # Documentation
    └── README.md        # This file
```

## Quick Start

1. **Prerequisites**
   ```bash
   # Install AWS CLI and SAM CLI
   pip install aws-sam-cli
   aws configure
   ```

2. **Deploy**
   ```bash
   chmod +x scripts/deploy.sh
   ./scripts/deploy.sh prod
   ```

3. **Access**
   - Use the provided Website URL from deployment output

## Features

- **Voice Input**: Web Audio API with noise suppression
- **Speech-to-Text**: AWS Transcribe with automatic cleanup
- **AI Processing**: AWS Bedrock with Claude 3 Sonnet
- **Text-to-Speech**: AWS Polly with neural voices
- **Real-time Chat**: Interactive conversation interface

## AWS Services

- **Lambda**: Serverless compute for voice processing
- **API Gateway**: RESTful API with CORS support
- **S3**: Static website hosting and audio storage
- **Transcribe**: Speech-to-text conversion
- **Bedrock**: AI model inference
- **Polly**: Text-to-speech synthesis

## Environment Support

- `dev`: Development environment
- `staging`: Staging environment  
- `prod`: Production environment

## Security

- IAM roles with least privilege access
- S3 buckets with public access blocked
- CORS configured for secure cross-origin requests
- Automatic audio file cleanup (24-hour lifecycle)