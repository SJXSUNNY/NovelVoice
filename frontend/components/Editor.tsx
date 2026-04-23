'use client';

import { useCallback, useEffect, useState, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Highlight from '@tiptap/extension-highlight';
import Placeholder from '@tiptap/extension-placeholder';
import { useEditorStore } from '@/stores/editorStore';
import { PARAGRAPH_TYPE_COLORS } from '@/lib/types';
import { ParagraphMark, ParagraphBgColors } from '@/lib/tiptap/paragraphMark';
import { v4 as uuidv4 } from 'uuid';
import type { EmotionTag, ParagraphType } from '@/lib/types';

interface HoverState {
  visible: boolean;
  x: number;
  y: number;
  paragraphId: string | null;
}

export function Editor() {
  const { content, setContent, paragraphs, updateParagraph, addParagraph } = useEditorStore();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [hoverState, setHoverState] = useState<HoverState>({
    visible: false,
    x: 0,
    y: 0,
    paragraphId: null,
  });
  const [cachedCount, setCachedCount] = useState(0);
  const paragraphIdMap = useRef<Map<number, string>>(new Map());
  const contentVersion = useRef(0);

  const handleShowHover = useCallback(
    (props: { x: number; y: number; paragraphId: string }) => {
      setHoverState({
        visible: true,
        x: props.x,
        y: props.y,
        paragraphId: props.paragraphId,
      });
    },
    []
  );

  const handleHideHover = useCallback(() => {
    setHoverState((prev) => ({ ...prev, visible: false }));
  }, []);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Highlight.configure({ multicolor: true }),
      Placeholder.configure({
        placeholder: '在这里输入小说文本，每行一个段落...',
      }),
      ParagraphMark,
    ],
    content: '',
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      setContent(html);
      contentVersion.current++;
    },
  });

  const handleAnalyze = useCallback(async () => {
    if (!content || content === '<p></p>') return;

    setIsAnalyzing(true);
    setCachedCount(0);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) {
        throw new Error('Analysis request failed');
      }

      const data = await response.json();

      if (data.cached) {
        setCachedCount(data.paragraphs?.length || 0);
      }

      if (data.paragraphs && editor) {
        const lines = content
          .replace(/<p>/g, '')
          .replace(/<\/p>/g, '\n')
          .replace(/<[^>]*>/g, '')
          .trim()
          .split('\n')
          .filter((l: string) => l.trim());

        const existingIds = new Set(paragraphs.map((p) => p.id));

        data.paragraphs.forEach((result: any, index: number) => {
          let paragraphId = paragraphIdMap.current.get(index);

          if (!paragraphId || !existingIds.has(paragraphId)) {
            paragraphId = uuidv4();
            paragraphIdMap.current.set(index, paragraphId);
          }

          updateParagraph(paragraphId, {
            type: result.type || 'unknown_dialogue',
            emotion: result.emotion || 'neutral',
            characterId: result.character_id,
          });
        });

        const { EditorState } = require('@tiptap/pm/state');
        const { Decoration, DecorationSet } = require('@tiptap/pm/view');

        if (data.paragraphs.length > 0 && editor.state) {
          const currentVersion = contentVersion.current;
          setTimeout(() => {
            if (contentVersion.current !== currentVersion) return;

            const paragraphElements = document.querySelectorAll(
              '.tiptap-editor p'
            );
            paragraphElements.forEach((el: Element, index: number) => {
              const analysis = data.paragraphs[index];
              if (analysis) {
                const paragraphId = paragraphIdMap.current.get(index);
                (el as HTMLElement).dataset.paragraphId = paragraphId;
                (el as HTMLElement).dataset.paragraphType = analysis.type;
                (el as HTMLElement).dataset.emotion = analysis.emotion;
              }
            });
          }, 100);
        }
      }
    } catch (error) {
      console.error('Analysis failed:', error);
    } finally {
      setIsAnalyzing(false);
    }
  }, [content, paragraphs, editor, updateParagraph, setContent]);

  const handleEditParagraph = useCallback(
    (paragraphId: string, field: string, value: any) => {
      updateParagraph(paragraphId, { [field]: value });
    },
    [updateParagraph]
  );

  const hoveredParagraph = paragraphs.find(
    (p) => p.id === hoverState.paragraphId
  );

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-bold">文本编辑器</h2>
          {cachedCount > 0 && (
            <span className="text-sm text-green-600 bg-green-50 px-2 py-1 rounded">
              使用缓存: {cachedCount} 段落
            </span>
          )}
        </div>
        <button
          onClick={handleAnalyze}
          disabled={isAnalyzing || !content || content === '<p></p>'}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50 hover:bg-blue-700 transition-colors"
        >
          {isAnalyzing ? '分析中...' : 'AI 分析文本'}
        </button>
      </div>

      <div
        className="tiptap-editor bg-white border-gray-200 min-h-[400px]"
        onMouseLeave={handleHideHover}
      >
        <EditorContent editor={editor} />
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold">段落预览</h3>
          <div className="flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-green-200"></span>旁白
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-blue-200"></span>对话
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-yellow-200"></span>未知
            </span>
          </div>
        </div>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {paragraphs.map((p, index) => (
            <div
              key={p.id}
              className={`p-3 rounded border cursor-pointer transition-all hover:shadow-md ${PARAGRAPH_TYPE_COLORS[p.type]}`}
              onClick={() => {
                setHoverState({
                  visible: true,
                  x: window.innerWidth / 2,
                  y: 100,
                  paragraphId: p.id,
                });
              }}
            >
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="text-xs text-gray-500 w-6">{index + 1}</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded ${
                    p.type === 'narration'
                      ? 'bg-green-200'
                      : p.type === 'dialogue'
                      ? 'bg-blue-200'
                      : 'bg-yellow-200'
                  }`}
                >
                  {p.type}
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded ${
                    p.emotion === 'happy'
                      ? 'bg-yellow-200'
                      : p.emotion === 'sad'
                      ? 'bg-blue-200'
                      : p.emotion === 'angry'
                      ? 'bg-red-200'
                      : p.emotion === 'tense'
                      ? 'bg-purple-200'
                      : 'bg-gray-200'
                  }`}
                >
                  {p.emotion}
                </span>
                {p.characterId && (
                  <span className="text-xs px-2 py-0.5 rounded bg-purple-200">
                    角色
                  </span>
                )}
                <span className="text-xs text-gray-500">
                  {p.speed !== 1.0 ? `${p.speed}x` : ''}
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded ml-auto ${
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
              <p className="text-sm">{p.text}</p>
            </div>
          ))}
        </div>
      </div>

      {hoverState.visible && hoveredParagraph && (
        <div
          className="fixed z-50 bg-white rounded-lg shadow-xl border p-4 min-w-[280px]"
          style={{
            left: `${Math.min(hoverState.x, window.innerWidth - 320)}px`,
            top: `${Math.min(hoverState.y, window.innerHeight - 300)}px`,
          }}
        >
          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-500 block mb-1">类型</label>
              <select
                value={hoveredParagraph.type}
                onChange={(e) =>
                  handleEditParagraph(
                    hoveredParagraph.id,
                    'type',
                    e.target.value as ParagraphType
                  )
                }
                className="w-full px-2 py-1 border rounded text-sm"
              >
                <option value="narration">旁白</option>
                <option value="dialogue">对话</option>
                <option value="unknown_dialogue">未知对话</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">情感</label>
              <select
                value={hoveredParagraph.emotion}
                onChange={(e) =>
                  handleEditParagraph(
                    hoveredParagraph.id,
                    'emotion',
                    e.target.value as EmotionTag
                  )
                }
                className="w-full px-2 py-1 border rounded text-sm"
              >
                <option value="neutral">中性</option>
                <option value="happy">开心</option>
                <option value="sad">悲伤</option>
                <option value="angry">愤怒</option>
                <option value="tense">紧张</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">
                语速 ({hoveredParagraph.speed}x)
              </label>
              <input
                type="range"
                min="0.8"
                max="1.2"
                step="0.1"
                value={hoveredParagraph.speed}
                onChange={(e) =>
                  handleEditParagraph(
                    hoveredParagraph.id,
                    'speed',
                    parseFloat(e.target.value)
                  )
                }
                className="w-full"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">
                停顿 (ms)
              </label>
              <input
                type="number"
                min="0"
                max="5000"
                value={hoveredParagraph.pauseAfterMs}
                onChange={(e) =>
                  handleEditParagraph(
                    hoveredParagraph.id,
                    'pauseAfterMs',
                    parseInt(e.target.value) || 0
                  )
                }
                className="w-full px-2 py-1 border rounded text-sm"
              />
            </div>
          </div>
          <button
            onClick={handleHideHover}
            className="mt-3 w-full px-3 py-1 bg-gray-100 rounded text-sm hover:bg-gray-200"
          >
            关闭
          </button>
        </div>
      )}
    </div>
  );
}
