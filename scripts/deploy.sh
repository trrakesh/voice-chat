#!/bin/bash

set -e

ENVIRONMENT=${1:-prod}
STACK_NAME="voice-ai-chat-${ENVIRONMENT}"

echo "Deploying Voice AI Chat Application to ${ENVIRONMENT}..."

# Build and deploy SAM application
cd infrastructure
sam build
sam deploy --stack-name $STACK_NAME \
           --parameter-overrides Environment=$ENVIRONMENT \
           --capabilities CAPABILITY_IAM \
           --resolve-s3

# Get outputs
API_ENDPOINT=$(aws cloudformation describe-stacks \
    --stack-name $STACK_NAME \
    --region us-east-1 \
    --query 'Stacks[0].Outputs[?OutputKey==`ApiEndpoint`].OutputValue' \
    --output text)

WEBSITE_URL=$(aws cloudformation describe-stacks \
    --stack-name $STACK_NAME \
    --region us-east-1 \
    --query 'Stacks[0].Outputs[?OutputKey==`WebsiteUrl`].OutputValue' \
    --output text)

FRONTEND_BUCKET=$(aws cloudformation describe-stacks \
    --stack-name $STACK_NAME \
    --region us-east-1 \
    --query 'Stacks[0].Outputs[?OutputKey==`FrontendBucket`].OutputValue' \
    --output text)

# Update frontend with API endpoint
cd ../web
sed "s|API_ENDPOINT_PLACEHOLDER|$API_ENDPOINT|g" index.html > index-prod.html

# Upload frontend files
aws s3 cp index-prod.html s3://$FRONTEND_BUCKET/index.html --region us-east-1
aws s3 cp styles.css s3://$FRONTEND_BUCKET/ --region us-east-1
aws s3 cp app.js s3://$FRONTEND_BUCKET/ --region us-east-1

# Cleanup
rm index-prod.html

echo "Deployment complete!"
echo "Website URL: $WEBSITE_URL"
echo "API Endpoint: $API_ENDPOINT"