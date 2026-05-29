class VADProcessor extends AudioWorkletProcessor {
    constructor(options) {
        super();
        // Simple single-threshold configuration for speech detection
        this.ENERGY_THRESHOLD = 0.02;
        this.SAMPLE_RATE = 44100;
        this.participantId = options?.processorOptions?.participantId || 'unknown';
        this.energyHistory = [];
        this.energyHistorySize = 10; // smoothing window
        this.inSpeech = false;
        this.segmentStartTime = 0;
        this.framesProcessed = 0;
        this.DEBUG_SAMPLE_INTERVAL = 60; // ~1s
        this.rmsCounter = 0;
        this.rmsThrottleFrames = 1000;
        
        this.now = () => (globalThis?.performance?.now ? globalThis.performance.now() : Date.now());
        this.port.onmessage = (event) => {
            if (event.data.type === 'setSampleRate') {
                this.SAMPLE_RATE = event.data.sampleRate;
            } else if (event.data.type === 'setParticipantId') {
                this.participantId = event.data.participantId;
            }
        };
    }

    process(inputs, outputs, parameters) {
        const input = inputs[0];
    let currentEnergy = 0;
    let smoothedEnergy = 0;
    let isTalking = this.inSpeech;

        if (input.length > 0) {
            const channelData = input[0];
            let sum = 0;

            // Calculate RMS energy
            for (let i = 0; i < channelData.length; i++) {
                sum += channelData[i] ** 2;
            }
            currentEnergy = Math.sqrt(sum / channelData.length);
            // Throttled RMS debug
            this.rmsCounter++;
            if (this.rmsCounter % this.rmsThrottleFrames === 0) {
                this.port.postMessage({ type: 'VAD_DEBUG', stage: 'rms_sample', rms: currentEnergy, senderId: this.participantId, ts: Date.now(), isTalking });
            }
            
            // Smooth energy using rolling average
            this.energyHistory.push(currentEnergy);
            if (this.energyHistory.length > this.energyHistorySize) {
                this.energyHistory.shift();
            }
            
            smoothedEnergy = this.energyHistory.reduce((a, b) => a + b, 0) / this.energyHistory.length;
            const talkingNow = smoothedEnergy > this.ENERGY_THRESHOLD;
            
            // Simple state transitions based on energy threshold
            if (talkingNow && !this.inSpeech) {
                this.inSpeech = true;
                this.segmentStartTime = this.now();
                this.port.postMessage({ type: 'VAD_DEBUG', stage: 'segment_start', ts: Date.now(), senderId: this.participantId, isTalking: true });
            } else if (!talkingNow && this.inSpeech) {
                const durationMs = this.now() - this.segmentStartTime;
                this.port.postMessage({ type: 'VAD_DEBUG', stage: 'segment_end', durationMs, energy: currentEnergy, senderId: this.participantId, isTalking: false });
                this.inSpeech = false;
                this.segmentStartTime = 0;
            }
            
            isTalking = this.inSpeech;
        }

        // Use safe timer
        const currentTime = this.now();
        
        // Emit lightweight updates (only state, no SPEAK events)
        if (isTalking) {
            const durationMs = currentTime - this.segmentStartTime;
            if (durationMs % 500 < 128) {
                this.port.postMessage({ type: 'VAD_DEBUG', stage: 'ongoing', durationMs, energy: currentEnergy, senderId: this.participantId, isTalking: true });
            }
            this.port.postMessage({ type: 'VAD_UPDATE', isTalking: true, energy: currentEnergy, durationMs, senderId: this.participantId });
        }

        // Periodic internal state trace (lightweight)
        this.framesProcessed++;
        if (this.framesProcessed % this.DEBUG_SAMPLE_INTERVAL === 0) {
            const activeDuration = this.inSpeech ? (currentTime - this.segmentStartTime) : 0;
            this.port.postMessage({
                type: 'VAD_TRACE',
                senderId: this.participantId,
                isTalking: this.inSpeech,
                activeDuration,
                energy: currentEnergy,
                smoothedEnergy,
                energyThreshold: this.ENERGY_THRESHOLD,
                now: Date.now()
            });
        }

        return true;
    }
}
registerProcessor('vad-processor', VADProcessor);
