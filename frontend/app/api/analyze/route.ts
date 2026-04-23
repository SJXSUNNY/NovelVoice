import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import {
  AnalyzeRequestSchema,
  AnalyzeResponseSchema,
  AnalysisResultSchema,
} from '@/lib/api-schemas';
import { getCachedAnalysis, setCachedAnalysis } from '@/lib/cache';

const EMOTION_FALLBACK_REGEX = /[""]([^""]+)[""]/g;

function fallbackParse(text: string) {
  const results: Array<{
    paragraph_id: string;
    type: 'dialogue' | 'narration';
    character_id?: string;
    emotion: 'neutral';
    confidence: number;
    text: string;
  }> = [];
  const lines = text.split('\n').filter((l) => l.trim());

  for (const line of lines) {
    const quotedMatches = [...line.matchAll(EMOTION_FALLBACK_REGEX)];
    if (quotedMatches.length > 0) {
      for (const match of quotedMatches) {
        results.push({
          paragraph_id: uuidv4(),
          type: 'dialogue',
          character_id: undefined,
          emotion: 'neutral',
          confidence: 0.5,
          text: match[1],
        });
      }
    } else {
      results.push({
        paragraph_id: uuidv4(),
        type: 'narration',
        character_id: undefined,
        emotion: 'neutral',
        confidence: 0.5,
        text: line,
      });
    }
  }
  return results;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = AnalyzeRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: parsed.error.errors },
        { status: 400 }
      );
    }

    const { content } = parsed.data;

    const cached = await getCachedAnalysis(content);
    if (cached) {
      console.log('Using cached analysis');
      const response = AnalyzeResponseSchema.parse({
        paragraphs: cached.paragraphs,
        cached: true,
      });
      return NextResponse.json(response);
    }

    const llmUrl = process.env.LLM_BASE_URL || 'http://127.0.0.1:5001';
    const llmApiKey = process.env.LLM_API_KEY || '';

    let analysisResult: Array<{
      paragraph_id: string;
      type: 'narration' | 'dialogue' | 'unknown_dialogue';
      character_id?: string;
      emotion: 'neutral' | 'happy' | 'sad' | 'angry' | 'tense';
      confidence: number;
    }> = [];

    try {
      const llmResponse = await fetch(`${llmUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(llmApiKey && { Authorization: `Bearer ${llmApiKey}` }),
        },
        body: JSON.stringify({
          model: 'local-model',
          messages: [
            {
              role: 'system',
              content: `分析以下小说文本，为每个段落标注类型和情感。

类型选项：
- narration: 旁白叙述
- dialogue: 对话内容
- unknown_dialogue: 未知对话（引号外的疑似对话）

情感选项：neutral, happy, sad, angry, tense

仅返回 JSON 数组格式：
[
  {"paragraph_id": "uuid", "type": "narration|dialogue|unknown_dialogue", "character_id": "optional", "emotion": "neutral|happy|sad|angry|tense", "confidence": 0.0-1.0, "text": "原文"}
]`,
            },
            {
              role: 'user',
              content,
            },
          ],
          temperature: 0.3,
        }),
        signal: AbortSignal.timeout(30000),
      });

      if (llmResponse.ok) {
        const llmData = await llmResponse.json();
        const llmContent = llmData.choices?.[0]?.message?.content;

        if (llmContent) {
          const jsonMatch = llmContent.match(/\[[\s\S]*?\]/);
          if (jsonMatch) {
            try {
              const parsedJson = JSON.parse(jsonMatch[0]);
              if (Array.isArray(parsedJson)) {
                const validated = AnalysisResultSchema.array().safeParse(parsedJson);
                if (validated.success) {
                  analysisResult = validated.data.map((item) => ({
                    ...item,
                    text: (item as any).text || '',
                  }));
                }
              }
            } catch (parseError) {
              console.warn('JSON parse failed:', parseError);
            }
          }
        }
      }
    } catch (llmError) {
      console.warn('LLM analysis failed, using fallback:', llmError);
    }

    if (analysisResult.length === 0) {
      analysisResult = fallbackParse(content);
    }

    await setCachedAnalysis(content, analysisResult);

    const response = AnalyzeResponseSchema.parse({
      paragraphs: analysisResult,
      cached: false,
    });

    return NextResponse.json(response);
  } catch (error) {
    console.error('Analysis error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
