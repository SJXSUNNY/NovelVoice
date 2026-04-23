export type EmotionTag = 'neutral' | 'happy' | 'sad' | 'angry' | 'tense';

export type ParagraphType = 'narration' | 'dialogue' | 'unknown_dialogue';

export type TaskStatus = 'queued' | 'synthesizing' | 'done' | 'failed';

export interface Paragraph {
  id: string;
  text: string;
  type: ParagraphType;
  characterId?: string;
  emotion: EmotionTag;
  voiceId: string;
  speed: number;
  pauseAfterMs: number;
  status: TaskStatus;
}

export interface AudioAsset {
  id: string;
  paragraphId: string;
  filePath: string;
  mimeType: 'audio/wav' | 'audio/mp3';
  durationMs: number;
  createdAt: Date;
}

export interface TaskQueue {
  id: string;
  chapterId: string;
  status: 'queued' | 'processing' | 'paused' | 'done' | 'failed';
  progress: number;
  errorMessage?: string;
  createdAt: Date;
}

export interface Character {
  id: string;
  name: string;
  voiceId: string;
  promptAudioPath?: string;
}

export const EMOTION_COLORS: Record<EmotionTag, string> = {
  neutral: 'bg-gray-200',
  happy: 'bg-yellow-200',
  sad: 'bg-blue-200',
  angry: 'bg-red-200',
  tense: 'bg-purple-200',
};

export const PARAGRAPH_TYPE_COLORS: Record<ParagraphType, string> = {
  narration: 'bg-green-100 border-green-500',
  dialogue: 'bg-blue-100 border-blue-500',
  unknown_dialogue: 'bg-yellow-100 border-yellow-500',
};
