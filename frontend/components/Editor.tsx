'use client';

import { useCallback, useEffect, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Highlight from '@tiptap/extension-highlight';
import Placeholder from '@tiptap/extension-placeholder';
import { useEditorStore } from '@/stores/editorStore';
import { PARAGRAPH_TYPE_COLORS } from '@/lib/types';

export function Editor() {
  const { content, setContent, paragraphs, updateParagraph } = useEditorStore();
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Highlight.configure({ multicolor: true }),
      Placeholder.configure({
        placeholder: '在这里输入小说文本...',
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      setContent(editor.getHTML());
    },
  });

  const handleAnalyze = useCallback(async () => {
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      const data = await response.json();
      if (data.paragraphs) {
        data.paragraphs.forEach((p: any) => {
          updateParagraph(p.id, {
            type: p.type,
            emotion: p.emotion,
            characterId: p.characterId,
          });
        });
      }
    } catch (error) {
      console.error('Analysis failed:', error);
    } finally {
      setIsAnalyzing(false);
    }
  }, [content, updateParagraph]);

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">文本编辑器</h2>
        <button
          onClick={handleAnalyze}
          disabled={isAnalyzing || !content}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50 hover:bg-blue-700 transition-colors"
        >
          {isAnalyzing ? '分析中...' : 'AI 分析文本'}
        </button>
      </div>
      <div className="tiptap-editor bg-white border-gray-200">
        <EditorContent editor={editor} />
      </div>
      <div className="mt-4">
        <h3 className="text-lg font-semibold mb-2">段落预览</h3>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {paragraphs.map((p) => (
            <div
              key={p.id}
              className={`p-3 rounded border ${PARAGRAPH_TYPE_COLORS[p.type]}`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs px-2 py-0.5 bg-gray-200 rounded">
                  {p.type}
                </span>
                <span className="text-xs px-2 py-0.5 bg-gray-200 rounded">
                  {p.emotion}
                </span>
                <span className="text-xs text-gray-500">
                  {p.speed !== 1.0 ? `${p.speed}x` : ''}
                </span>
              </div>
              <p className="text-sm">{p.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
