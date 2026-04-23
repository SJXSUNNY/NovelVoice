export function calculateCrossfade(
  currentSamples: Float32Array,
  nextSamples: Float32Array,
  crossfadeDurationMs: number = 50,
  sampleRate: number = 24000
): { fadedCurrent: Float32Array; fadedNext: Float32Array } {
  const crossfadeSamples = Math.floor((crossfadeDurationMs * sampleRate) / 1000);

  const fadedCurrent = new Float32Array(currentSamples);
  const fadedNext = new Float32Array(nextSamples);

  if (crossfadeSamples >= currentSamples.length || crossfadeSamples >= nextSamples.length) {
    return { fadedCurrent, fadedNext };
  }

  for (let i = 0; i < crossfadeSamples; i++) {
    const progress = i / crossfadeSamples;
    const fadeOut = Math.cos((progress * Math.PI) / 2);
    const fadeIn = Math.sin((progress * Math.PI) / 2);

    const currentIdx = currentSamples.length - crossfadeSamples + i;
    const nextIdx = i;

    fadedCurrent[currentIdx] = currentSamples[currentIdx] * fadeOut;
    fadedNext[nextIdx] = nextSamples[nextIdx] * fadeIn;
  }

  return { fadedCurrent, fadedNext };
}

export function applyGain(samples: Float32Array, gain: number): Float32Array {
  const result = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    result[i] = samples[i] * gain;
  }
  return result;
}

export function mixAudios(
  samples1: Float32Array,
  samples2: Float32Array,
  ratio1: number = 0.5,
  ratio2: number = 0.5
): Float32Array {
  const maxLength = Math.max(samples1.length, samples2.length);
  const result = new Float32Array(maxLength);

  for (let i = 0; i < maxLength; i++) {
    const s1 = i < samples1.length ? samples1[i] : 0;
    const s2 = i < samples2.length ? samples2[i] : 0;
    result[i] = s1 * ratio1 + s2 * ratio2;
  }

  return result;
}
