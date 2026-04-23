import { z } from 'zod';

export const EmotionTagSchema = z.enum(['neutral', 'happy', 'sad', 'angry', 'tense']);
export type EmotionTag = z.infer<typeof EmotionTagSchema>;

export const ParagraphTypeSchema = z.enum([
  'narration',
  'dialogue',
  'unknown_dialogue',
]);
export type ParagraphType = z.infer<typeof ParagraphTypeSchema>;

export const AnalysisResultSchema = z.object({
  paragraph_id: z.string(),
  type: ParagraphTypeSchema,
  character_id: z.string().optional(),
  emotion: EmotionTagSchema,
  confidence: z.number().min(0).max(1).default(1.0),
});

export const AnalyzeRequestSchema = z.object({
  content: z.string().min(1),
});

export const AnalyzeResponseSchema = z.object({
  paragraphs: z.array(AnalysisResultSchema),
  cached: z.boolean().default(false),
});
