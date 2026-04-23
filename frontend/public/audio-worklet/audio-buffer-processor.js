class AudioBufferProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = [];
    this.isPlaying = false;
    this.sampleRate = 24000;
    this.chunkSize = 4096;
    this.volume = 1.0;

    this.port.onmessage = (event) => {
      const { type, data } = event.data;

      switch (type) {
        case 'chunk':
          this.buffer.push(data);
          break;
        case 'play':
          this.isPlaying = true;
          break;
        case 'pause':
          this.isPlaying = false;
          break;
        case 'stop':
          this.buffer = [];
          this.isPlaying = false;
          break;
        case 'setVolume':
          this.volume = data;
          break;
        case 'clear':
          this.buffer = [];
          break;
      }
    };
  }

  process(inputs, outputs, parameters) {
    const output = outputs[0];
    const channel = output[0];

    if (!channel || !this.isPlaying || this.buffer.length === 0) {
      return true;
    }

    let outputIndex = 0;

    while (outputIndex < channel.length) {
      if (this.buffer.length === 0) {
        break;
      }

      const currentChunk = this.buffer[0];
      const samplesNeeded = channel.length - outputIndex;
      const samplesAvailable = currentChunk.length;

      if (samplesAvailable <= samplesNeeded) {
        for (let i = 0; i < samplesAvailable; i++) {
          channel[outputIndex + i] = currentChunk[i] * this.volume;
        }
        this.buffer.shift();
        outputIndex += samplesAvailable;
      } else {
        for (let i = 0; i < samplesNeeded; i++) {
          channel[outputIndex + i] = currentChunk[i] * this.volume;
        }
        this.buffer[0] = currentChunk.slice(samplesNeeded);
        outputIndex += samplesNeeded;
      }
    }

    return true;
  }
}

registerProcessor('audio-buffer-processor', AudioBufferProcessor);
