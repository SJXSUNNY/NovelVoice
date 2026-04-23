export interface AudioWorkletState {
  isInitialized: boolean;
  isPlaying: boolean;
  volume: number;
}

export class AudioWorkletManager {
  private context: AudioContext | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private gainNode: GainNode | null = null;
  private state: AudioWorkletState = {
    isInitialized: false,
    isPlaying: false,
    volume: 1.0,
  };

  async initialize(): Promise<void> {
    if (this.state.isInitialized) return;

    this.context = new AudioContext({ sampleRate: 24000 });

    try {
      await this.context.audioWorklet.addModule('/audio-worklet/audio-buffer-processor.js');
      this.workletNode = new AudioWorkletNode(this.context, 'audio-buffer-processor');
      this.gainNode = this.context.createGain();
      this.gainNode.gain.value = this.state.volume;

      this.workletNode.connect(this.gainNode);
      this.gainNode.connect(this.context.destination);

      this.state.isInitialized = true;
    } catch (error) {
      console.error('Failed to initialize AudioWorklet:', error);
      throw error;
    }
  }

  async resume(): Promise<void> {
    if (this.context?.state === 'suspended') {
      await this.context.resume();
    }
  }

  sendChunk(pcmData: ArrayBuffer): void {
    if (!this.workletNode) return;

    const int16Array = new Int16Array(pcmData);
    const float32Array = new Float32Array(int16Array.length);
    for (let i = 0; i < int16Array.length; i++) {
      float32Array[i] = int16Array[i] / 32768;
    }

    this.workletNode.port.postMessage({ type: 'chunk', data: float32Array });
  }

  play(): void {
    if (!this.workletNode) return;
    this.workletNode.port.postMessage({ type: 'play' });
    this.state.isPlaying = true;
  }

  pause(): void {
    if (!this.workletNode) return;
    this.workletNode.port.postMessage({ type: 'pause' });
    this.state.isPlaying = false;
  }

  stop(): void {
    if (!this.workletNode) return;
    this.workletNode.port.postMessage({ type: 'stop' });
    this.state.isPlaying = false;
  }

  clear(): void {
    if (!this.workletNode) return;
    this.workletNode.port.postMessage({ type: 'clear' });
  }

  setVolume(volume: number): void {
    this.state.volume = Math.max(0, Math.min(1, volume));
    if (this.gainNode) {
      this.gainNode.gain.value = this.state.volume;
    }
  }

  getState(): AudioWorkletState {
    return { ...this.state };
  }

  destroy(): void {
    if (this.workletNode) {
      this.workletNode.disconnect();
      this.workletNode = null;
    }
    if (this.gainNode) {
      this.gainNode.disconnect();
      this.gainNode = null;
    }
    if (this.context) {
      this.context.close();
      this.context = null;
    }
    this.state.isInitialized = false;
    this.state.isPlaying = false;
  }
}

export const audioWorkletManager = new AudioWorkletManager();
