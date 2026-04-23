import { useCallback, useEffect, useRef } from 'react';
import { audioWorkletManager } from '@/lib/audioWorklet';

const TTS_SERVICE_URL = process.env.NEXT_PUBLIC_TTS_SERVICE_URL || 'http://127.0.0.1:5000';
const TTS_SERVICE_TOKEN = process.env.NEXT_PUBLIC_TTS_SERVICE_TOKEN || 'dev-token-change-in-production';

interface UseAudioSynthesisOptions {
  onChunk?: (data: ArrayBuffer) => void;
  onComplete?: () => void;
  onError?: (error: Error) => void;
}

export function useAudioSynthesis(options: UseAudioSynthesisOptions = {}) {
  const { onChunk, onComplete, onError } = options;
  const abortControllerRef = useRef<AbortController | null>(null);
  const isPlayingRef = useRef(false);

  useEffect(() => {
    audioWorkletManager.initialize();

    return () => {
      audioWorkletManager.destroy();
    };
  }, []);

  const synthesize = useCallback(async (
    text: string,
    voiceId: string = 'default',
    speed: number = 1.0
  ) => {
    if (isPlayingRef.current) {
      stop();
    }

    abortControllerRef.current = new AbortController();
    isPlayingRef.current = true;

    try {
      await audioWorkletManager.initialize();
      await audioWorkletManager.resume();

      audioWorkletManager.clear();

      const response = await fetch(`${TTS_SERVICE_URL}/v1/synthesize/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${TTS_SERVICE_TOKEN}`,
        },
        body: JSON.stringify({
          text,
          voice_id: voiceId,
          speed,
          emotion: 'neutral',
          use_streaming: true,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`TTS service returned ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      audioWorkletManager.play();

      const decoder = new TextDecoder();
      let buffer = new Uint8Array(0);

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        const newBuffer = new Uint8Array(buffer.length + value.length);
        newBuffer.set(buffer);
        newBuffer.set(value, buffer.length);
        buffer = newBuffer;

        while (buffer.length >= 8192) {
          const chunk = buffer.slice(0, 8192);
          buffer = buffer.slice(8192);
          onChunk?.(chunk.buffer);
          audioWorkletManager.sendChunk(chunk.buffer);
        }
      }

      if (buffer.length > 0) {
        onChunk?.(buffer.buffer);
        audioWorkletManager.sendChunk(buffer.buffer);
      }

      onComplete?.();
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        console.error('Synthesis error:', error);
        onError?.(error as Error);
      }
    } finally {
      isPlayingRef.current = false;
    }
  }, [onChunk, onComplete, onError]);

  const stop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    audioWorkletManager.stop();
    isPlayingRef.current = false;
  }, []);

  const pause = useCallback(() => {
    audioWorkletManager.pause();
    isPlayingRef.current = false;
  }, []);

  const resume = useCallback(async () => {
    await audioWorkletManager.resume();
    audioWorkletManager.play();
    isPlayingRef.current = true;
  }, []);

  const setVolume = useCallback((volume: number) => {
    audioWorkletManager.setVolume(volume);
  }, []);

  return {
    synthesize,
    stop,
    pause,
    resume,
    setVolume,
    isPlaying: isPlayingRef.current,
  };
}
