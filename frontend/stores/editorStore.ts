import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type {
  Paragraph,
  Character,
  AudioAsset,
  TaskQueue,
  EmotionTag,
  ParagraphType,
} from '@/lib/types';

interface EditorState {
  content: string;
  paragraphs: Paragraph[];
  characters: Character[];
  audioAssets: Map<string, AudioAsset>;
  currentParagraphId: string | null;

  setContent: (content: string) => void;
  updateParagraph: (id: string, updates: Partial<Paragraph>) => void;
  addParagraph: (text: string) => Paragraph;
  deleteParagraph: (id: string) => void;
  setCurrentParagraph: (id: string | null) => void;
  addCharacter: (name: string, voiceId: string) => Character;
  updateCharacter: (id: string, updates: Partial<Character>) => void;
  deleteCharacter: (id: string) => void;
  addAudioAsset: (asset: AudioAsset) => void;
  removeAudioAsset: (id: string) => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  content: '',
  paragraphs: [],
  characters: [],
  audioAssets: new Map(),
  currentParagraphId: null,

  setContent: (content) => {
    const paragraphs = parseContentToParagraphs(content);
    set({ content, paragraphs });
  },

  updateParagraph: (id, updates) => {
    set((state) => ({
      paragraphs: state.paragraphs.map((p) =>
        p.id === id ? { ...p, ...updates } : p
      ),
    }));
  },

  addParagraph: (text) => {
    const paragraph: Paragraph = {
      id: uuidv4(),
      text,
      type: 'unknown_dialogue',
      emotion: 'neutral',
      voiceId: 'default',
      speed: 1.0,
      pauseAfterMs: 0,
      status: 'queued',
    };
    set((state) => ({
      paragraphs: [...state.paragraphs, paragraph],
    }));
    return paragraph;
  },

  deleteParagraph: (id) => {
    set((state) => ({
      paragraphs: state.paragraphs.filter((p) => p.id !== id),
    }));
  },

  setCurrentParagraph: (id) => {
    set({ currentParagraphId: id });
  },

  addCharacter: (name, voiceId) => {
    const character: Character = {
      id: uuidv4(),
      name,
      voiceId,
    };
    set((state) => ({
      characters: [...state.characters, character],
    }));
    return character;
  },

  updateCharacter: (id, updates) => {
    set((state) => ({
      characters: state.characters.map((c) =>
        c.id === id ? { ...c, ...updates } : c
      ),
    }));
  },

  deleteCharacter: (id) => {
    set((state) => ({
      characters: state.characters.filter((c) => c.id !== id),
    }));
  },

  addAudioAsset: (asset) => {
    set((state) => {
      const newAssets = new Map(state.audioAssets);
      newAssets.set(asset.id, asset);
      return { audioAssets: newAssets };
    });
  },

  removeAudioAsset: (id) => {
    set((state) => {
      const newAssets = new Map(state.audioAssets);
      newAssets.delete(id);
      return { audioAssets: newAssets };
    });
  },
}));

function parseContentToParagraphs(content: string): Paragraph[] {
  const lines = content.split('\n').filter((line) => line.trim());
  return lines.map((line) => ({
    id: uuidv4(),
    text: line,
    type: 'unknown_dialogue' as ParagraphType,
    emotion: 'neutral' as EmotionTag,
    voiceId: 'default',
    speed: 1.0,
    pauseAfterMs: 0,
    status: 'queued' as const,
  }));
}
