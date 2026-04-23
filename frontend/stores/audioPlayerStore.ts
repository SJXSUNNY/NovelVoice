import { create } from 'zustand';

interface AudioPlayerState {
  isPlaying: boolean;
  currentParagraphId: string | null;
  audioContext: AudioContext | null;
  audioQueue: string[];
  currentVolume: number;

  initAudioContext: () => void;
  play: (paragraphId: string) => void;
  pause: () => void;
  stop: () => void;
  setVolume: (volume: number) => void;
  addToQueue: (paragraphId: string) => void;
  clearQueue: () => void;
}

export const useAudioPlayerStore = create<AudioPlayerState>((set, get) => ({
  isPlaying: false,
  currentParagraphId: null,
  audioContext: null,
  audioQueue: [],
  currentVolume: 1.0,

  initAudioContext: () => {
    if (!get().audioContext) {
      const ctx = new AudioContext();
      set({ audioContext: ctx });
    }
  },

  play: (paragraphId) => {
    set({ currentParagraphId: paragraphId, isPlaying: true });
  },

  pause: () => {
    set({ isPlaying: false });
  },

  stop: () => {
    set({ currentParagraphId: null, isPlaying: false });
  },

  setVolume: (volume) => {
    set({ currentVolume: Math.max(0, Math.min(1, volume)) });
  },

  addToQueue: (paragraphId) => {
    set((state) => ({
      audioQueue: [...state.audioQueue, paragraphId],
    }));
  },

  clearQueue: () => {
    set({ audioQueue: [] });
  },
}));
