const AWS = require('aws-sdk');

const transcribe = new AWS.TranscribeService();
const bedrock = new AWS.BedrockRuntime();
const polly = new AWS.Polly();
const s3 = new AWS.S3();

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    try {
        const { audio, format = 'wav' } = JSON.parse(event.body);
        
        const transcript = await speechToText(audio, format);
        const aiResponse = await getAIResponse(transcript);
        const audioResponse = await textToSpeech(aiResponse);
        
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                transcript,
                aiResponse,
                audioResponse
            })
        };
        
    } catch (error) {
        console.error('Error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};

async function speechToText(base64Audio, format) {
    const audioBuffer = Buffer.from(base64Audio, 'base64');
    const bucketName = process.env.AUDIO_BUCKET;
    const key = `audio/${Date.now()}.${format}`;
    
    await s3.upload({
        Bucket: bucketName,
        Key: key,
        Body: audioBuffer,
        ContentType: `audio/${format}`
    }).promise();
    
    const jobName = `transcribe-${Date.now()}`;
    await transcribe.startTranscriptionJob({
        TranscriptionJobName: jobName,
        LanguageCode: 'en-US',
        MediaFormat: format,
        Media: {
            MediaFileUri: `s3://${bucketName}/${key}`
        }
    }).promise();
    
    return await waitForTranscription(jobName);
}

async function waitForTranscription(jobName) {
    for (let i = 0; i < 30; i++) {
        const result = await transcribe.getTranscriptionJob({
            TranscriptionJobName: jobName
        }).promise();
        
        const status = result.TranscriptionJob.TranscriptionJobStatus;
        
        if (status === 'COMPLETED') {
            const transcriptUri = result.TranscriptionJob.Transcript.TranscriptFileUri;
            const response = await fetch(transcriptUri);
            const data = await response.json();
            return data.results.transcripts[0].transcript;
        } else if (status === 'FAILED') {
            throw new Error('Transcription failed');
        }
        
        await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    throw new Error('Transcription timeout');
}

async function getAIResponse(text) {
    try {
        const modelId = process.env.BEDROCK_MODEL_ID || 'amazon.titan-text-express-v1';
        let requestBody, responseField;
        
        if (modelId.includes('anthropic')) {
            requestBody = {
                anthropic_version: "bedrock-2023-05-31",
                max_tokens: 1000,
                messages: [{ role: "user", content: text }]
            };
            responseField = 'content[0].text';
        } else {
            // Amazon Titan format
            requestBody = {
                inputText: text,
                textGenerationConfig: {
                    maxTokenCount: 1000,
                    temperature: 0.7
                }
            };
            responseField = 'results[0].outputText';
        }
        
        const response = await bedrock.invokeModel({
            modelId,
            contentType: 'application/json',
            accept: 'application/json',
            body: JSON.stringify(requestBody)
        }).promise();
        
        const responseBody = JSON.parse(response.body.toString());
        
        if (modelId.includes('anthropic')) {
            return responseBody.content[0].text;
        } else {
            return responseBody.results[0].outputText;
        }
    } catch (error) {
        console.error('Bedrock error:', error);
        return `I'm a voice AI assistant. I heard you say: "${text}". I'm currently using a fallback response because the AI model needs to be properly configured.`;
    }
}

async function textToSpeech(text) {
    const response = await polly.synthesizeSpeech({
        Text: text,
        OutputFormat: 'mp3',
        VoiceId: 'Joanna',
        Engine: 'neural'
    }).promise();
    
    return response.AudioStream.toString('base64');
}