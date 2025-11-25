class VoiceAIChat {
    constructor() {
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.isRecording = false;
        
        this.elements = {
            recordBtn: document.getElementById('recordBtn'),
            stopBtn: document.getElementById('stopBtn'),
            chatContainer: document.getElementById('chatContainer'),
            status: document.getElementById('status')
        };
        
        this.init();
    }
    
    init() {
        this.elements.recordBtn.addEventListener('click', () => this.startRecording());
        this.elements.stopBtn.addEventListener('click', () => this.stopRecording());
        this.checkMicrophoneSupport();
    }
    
    checkMicrophoneSupport() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            this.updateStatus('❌ Browser does not support microphone access');
            this.elements.recordBtn.disabled = true;
        } else if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
            this.updateStatus('⚠️ HTTPS required for microphone access');
        } else {
            this.updateStatus('🎤 Click "Start Recording" and allow microphone permission');
        }
    }
    
    async startRecording() {
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error('getUserMedia not supported in this browser');
            }
            
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.mediaRecorder = new MediaRecorder(stream);
            this.audioChunks = [];
            
            this.mediaRecorder.ondataavailable = (event) => {
                this.audioChunks.push(event.data);
            };
            
            this.mediaRecorder.onstop = () => this.processAudio();
            
            this.mediaRecorder.start();
            this.isRecording = true;
            this.updateUI();
            this.updateStatus('Recording...');
            
        } catch (error) {
            console.error('Error accessing microphone:', error);
            if (error.name === 'NotAllowedError') {
                this.updateStatus('❌ Microphone access denied. Please allow microphone permission and refresh.');
            } else if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
                this.updateStatus('❌ HTTPS required for microphone access');
            } else {
                this.updateStatus('❌ Could not access microphone: ' + error.message);
            }
        }
    }
    
    stopRecording() {
        if (this.mediaRecorder && this.isRecording) {
            this.mediaRecorder.stop();
            this.mediaRecorder.stream.getTracks().forEach(track => track.stop());
            this.isRecording = false;
            this.updateUI();
            this.updateStatus('Processing...');
        }
    }
    
    async processAudio() {
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/wav' });
        
        try {
            const base64Audio = await this.blobToBase64(audioBlob);
            
            const response = await fetch(`${window.API_ENDPOINT}/voice-chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    audio: base64Audio,
                    format: 'wav'
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.addMessage(result.transcript, 'user');
                this.addMessage(result.aiResponse, 'ai');
                
                if (result.audioResponse) {
                    this.playAudio(result.audioResponse);
                }
            } else {
                this.updateStatus('Error: ' + result.error);
            }
            
        } catch (error) {
            console.error('Error processing audio:', error);
            this.updateStatus('Error processing audio');
        }
        
        this.updateStatus('Ready to record');
    }
    
    blobToBase64(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }
    
    addMessage(text, type) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.textContent = text;
        this.elements.chatContainer.appendChild(messageDiv);
        this.elements.chatContainer.scrollTop = this.elements.chatContainer.scrollHeight;
    }
    
    playAudio(base64Audio) {
        const audio = new Audio(`data:audio/mp3;base64,${base64Audio}`);
        audio.play().catch(error => {
            console.error('Error playing audio:', error);
            if (error.name === 'NotAllowedError') {
                this.updateStatus('🔊 Click anywhere to enable audio playback');
                document.addEventListener('click', () => {
                    audio.play().catch(e => console.log('Audio play failed:', e));
                }, { once: true });
            }
        });
    }
    
    updateUI() {
        this.elements.recordBtn.disabled = this.isRecording;
        this.elements.stopBtn.disabled = !this.isRecording;
        
        if (this.isRecording) {
            this.elements.recordBtn.classList.add('recording');
        } else {
            this.elements.recordBtn.classList.remove('recording');
        }
    }
    
    updateStatus(message) {
        this.elements.status.textContent = message;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new VoiceAIChat();
});