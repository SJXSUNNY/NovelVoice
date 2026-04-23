'use client';

import { useAudioSynthesis } from '@/lib/hooks/useAudioSynthesis';
import { useEditorStore } from '@/stores/editorStore';
import { useState, useCallback } from 'react';

export function AudioPlayer() {
  const { paragraphs, updateParagraph } = useEditorStore();
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentParagraphId, setCurrentParagraphId] = useState<string | null>(null);

  const { synthesize, stop, setVolume } = useAudioSynthesis({
    onComplete: () => {
      setIsPlaying(false);
      if (currentParagraphId) {
        updateParagraph(currentParagraphId, { status: 'done' });
      }
    },
    onError: (error) => {
      console.error('Synthesis error:', error);
      setIsPlaying(false);
      if (currentParagraphId) {
        updateParagraph(currentParagraphId, { status: 'failed' });
      }
    },
  });

  const handlePlay = useCallback(
    async (paragraphId: string) => {
      const paragraph = paragraphs.find((p) => p.id === paragraphId);
      if (!paragraph) return;

      if (isPlaying && currentParagraphId === paragraphId) {
        stop();
        setIsPlaying(false);
        return;
      }

      if (currentParagraphId !== paragraphId) {
        stop();
      }

      setCurrentParagraphId(paragraphId);
      setIsPlaying(true);
      updateParagraph(paragraphId, { status: 'synthesizing' });

      await synthesize(paragraph.text, paragraph.voiceId, paragraph.speed);
    },
    [paragraphs, isPlaying, currentParagraphId, synthesize, stop, updateParagraph]
  );

  const handleStop = useCallback(() => {
    stop();
    setIsPlaying(false);
    setCurrentParagraphId(null);
  }, [stop]);

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setVolume(parseFloat(e.target.value));
    },
    [setVolume]
  );

  const handleSynthesizeAll = useCallback(async () => {
    for (const paragraph of paragraphs) {
      if (paragraph.status !== 'done') {
        setCurrentParagraphId(paragraph.id);
        updateParagraph(paragraph.id, { status: 'synthesizing' });
        await synthesize(paragraph.text, paragraph.voiceId, paragraph.speed);
      }
    }
  }, [paragraphs, synthesize, updateParagraph]);

  const currentParagraph = paragraphs.find((p) => p.id === currentParagraphId);
  const pendingCount = paragraphs.filter((p) => p.status !== 'done').length;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-bold mb-4">音频播放</h2>

      <div className="flex items-center gap-4 mb-4">
        <button
          onClick={handleStop}
          disabled={!isPlaying && !currentParagraphId}
          className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors disabled:opacity-50"
        >
          停止
        </button>
        <button
          onClick={handleSynthesizeAll}
          disabled={isPlaying || pendingCount === 0}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          {isPlaying ? '合成中...' : `合成全部 (${pendingCount})`}
        </button>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">音量</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            defaultValue="1"
            onChange={handleVolumeChange}
            className="w-24"
          />
        </div>
      </div>

      {currentParagraph && (
        <div className="p-3 bg-blue-50 rounded-lg mb-4">
          <p className="text-sm text-gray-600">
            {isPlaying ? '正在合成: ' : '当前: '}
            {currentParagraph.text.substring(0, 80)}
            {currentParagraph.text.length > 80 ? '...' : ''}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <span
              className={`text-xs px-2 py-0.5 rounded ${
                currentParagraph.status === 'synthesizing'
                  ? 'bg-yellow-200'
                  : currentParagraph.status === 'done'
                  ? 'bg-green-200'
                  : 'bg-gray-200'
              }`}
            >
              {currentParagraph.status}
            </span>
            <span className="text-xs text-gray-500">
              情感: {currentParagraph.emotion} | 语速: {currentParagraph.speed}x
            </span>
          </div>
        </div>
      )}

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {paragraphs.map((p, index) => (
          <div
            key={p.id}
            className={`p-3 rounded-lg border cursor-pointer transition-colors ${
              currentParagraphId === p.id
                ? 'bg-blue-100 border-blue-500'
                : 'hover:bg-gray-50 border-gray-200'
            } ${p.status === 'failed' ? 'border-red-500' : ''}`}
            onClick={() => handlePlay(p.id)}
          >
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2 flex-1">
                <span className="text-xs text-gray-400 w-6">{index + 1}</span>
                <p className="text-sm truncate flex-1">{p.text}</p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs px-2 py-0.5 rounded ${
                    p.type === 'dialogue'
                      ? 'bg-blue-200'
                      : p.type === 'narration'
                      ? 'bg-green-200'
                      : 'bg-yellow-200'
                  }`}
                >
                  {p.type}
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded ${
                    p.status === 'done'
                      ? 'bg-green-200'
                      : p.status === 'synthesizing'
                      ? 'bg-yellow-200'
                      : p.status === 'failed'
                      ? 'bg-red-200'
                      : 'bg-gray-200'
                  }`}
                >
                  {p.status}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {paragraphs.length === 0 && (
        <p className="text-gray-500 text-center py-4">
          暂无音频段落，请在编辑器中输入文本并分析
        </p>
      )}
    </div>
  );
}
