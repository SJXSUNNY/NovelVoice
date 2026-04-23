import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const SynthesisRequestSchema = z.object({
  text: z.string().min(1),
  voiceId: z.string().default('default'),
  speed: z.number().min(0.8).max(1.2).default(1.0),
  emotion: z.enum(['neutral', 'happy', 'sad', 'angry', 'tense']).default('neutral'),
});

const TTS_SERVICE_URL = process.env.TTS_SERVICE_URL || 'http://127.0.0.1:5000';
const TTS_SERVICE_TOKEN = process.env.TTS_SERVICE_TOKEN || 'dev-token-change-in-production';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = SynthesisRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: parsed.error.errors },
        { status: 400 }
      );
    }

    const { text, voiceId, speed, emotion } = parsed.data;

    const ttsResponse = await fetch(`${TTS_SERVICE_URL}/v1/synthesize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${TTS_SERVICE_TOKEN}`,
      },
      body: JSON.stringify({
        text,
        voice_id: voiceId,
        speed,
        emotion,
        use_streaming: true,
      }),
    });

    if (!ttsResponse.ok) {
      throw new Error(`TTS service returned ${ttsResponse.status}`);
    }

    const audioBuffer = await ttsResponse.arrayBuffer();

    return new NextResponse(audioBuffer, {
      headers: {
        'Content-Type': 'audio/pcm',
        'Content-Length': audioBuffer.byteLength.toString(),
      },
    });
  } catch (error) {
    console.error('Synthesis error:', error);
    return NextResponse.json(
      { error: 'Synthesis failed' },
      { status: 500 }
    );
  }
}
