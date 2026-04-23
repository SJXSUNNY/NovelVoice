'use client';

import { useState } from 'react';
import { useEditorStore } from '@/stores/editorStore';
import { Editor } from '@/components/Editor';
import { CharacterPanel } from '@/components/CharacterPanel';
import { AudioPlayer } from '@/components/AudioPlayer';
import { Toolbar } from '@/components/Toolbar';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'editor' | 'characters'>('editor');

  return (
    <main className="min-h-screen bg-gray-50">
      <Toolbar />
      <div className="container mx-auto py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            <Editor />
          </div>
          <div className="lg:col-span-1">
            <CharacterPanel />
          </div>
        </div>
        <div className="mt-6">
          <AudioPlayer />
        </div>
      </div>
    </main>
  );
}
