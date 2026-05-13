
/**
 * Utility class for handling real-time audio input and output.
 */
export class AudioStreamer {
  private audioContext: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private processor: AudioWorkletNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private outputWorklet: AudioWorkletNode | null = null;
  private isConnected: boolean = false;

  constructor(private inputSampleRate: number = 16000, private outputSampleRate: number = 24000) {}

  private analyser: AnalyserNode | null = null;
  private dataArray: Uint8Array | null = null;
  private playbackContext: AudioContext | null = null;
  private nextStartTime: number = 0;

  async start(onAudioData: (base64: string) => void) {
    if (this.isConnected) return;
    
    this.audioContext = new AudioContext({ sampleRate: this.inputSampleRate });
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.source = this.audioContext.createMediaStreamSource(this.stream);

    const workletCode = `
      class InputProcessor extends AudioWorkletProcessor {
        process(inputs, outputs, parameters) {
          const input = inputs[0];
          if (input.length > 0) {
            const float32Data = input[0];
            const int16Data = new Int16Array(float32Data.length);
            for (let i = 0; i < float32Data.length; i++) {
              int16Data[i] = Math.max(-1, Math.min(1, float32Data[i])) * 0x7FFF;
            }
            this.port.postMessage(int16Data);
          }
          return true;
        }
      }
      registerProcessor('input-processor', InputProcessor);
    `;

    const blob = new Blob([workletCode], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    await this.audioContext.audioWorklet.addModule(url);

    this.processor = new AudioWorkletNode(this.audioContext, 'input-processor');
    this.processor.port.onmessage = (event) => {
      onAudioData(this.arrayBufferToBase64(event.data.buffer));
    };

    this.source.connect(this.processor);
    this.isConnected = true;
  }

  async playAudioChunk(base64Data: string) {
    if (!this.playbackContext) {
      this.playbackContext = new AudioContext({ sampleRate: this.outputSampleRate });
      this.analyser = this.playbackContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.connect(this.playbackContext.destination);
      this.nextStartTime = this.playbackContext.currentTime;
    }

    if (this.playbackContext.state === 'suspended') {
      await this.playbackContext.resume();
    }

    const arrayBuffer = this.base64ToArrayBuffer(base64Data);
    const int16Data = new Int16Array(arrayBuffer);
    const float32Data = new Float32Array(int16Data.length);
    for (let i = 0; i < int16Data.length; i++) float32Data[i] = int16Data[i] / 32768;

    const audioBuffer = this.playbackContext.createBuffer(1, float32Data.length, this.outputSampleRate);
    audioBuffer.getChannelData(0).set(float32Data);

    const source = this.playbackContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.analyser!);

    const startTime = Math.max(this.nextStartTime, this.playbackContext.currentTime);
    source.start(startTime);
    this.nextStartTime = startTime + audioBuffer.duration;
  }

  getVolume(): number {
    if (!this.analyser || !this.dataArray) return 0;
    this.analyser.getByteFrequencyData(this.dataArray);
    let values = 0;
    for (let i = 0; i < this.dataArray.length; i++) values += this.dataArray[i];
    return values / this.dataArray.length / 255;
  }

  getFrequencyData(): Uint8Array | null {
    if (!this.analyser || !this.dataArray) return null;
    this.analyser.getByteFrequencyData(this.dataArray);
    return this.dataArray;
  }

  stop() {
    this.isConnected = false;
    this.stream?.getTracks().forEach(t => t.stop());
    this.audioContext?.close();
    this.playbackContext?.close();
    this.audioContext = null;
    this.playbackContext = null;
    this.nextStartTime = 0;
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binaryString = window.atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }
}
