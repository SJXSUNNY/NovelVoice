'use client';

import { useState } from 'react';
import { useEditorStore } from '@/stores/editorStore';

export function CharacterPanel() {
  const { characters, addCharacter, updateCharacter, deleteCharacter } =
    useEditorStore();
  const [newName, setNewName] = useState('');
  const [newVoiceId, setNewVoiceId] = useState('default');

  const handleAdd = () => {
    if (newName.trim()) {
      addCharacter(newName.trim(), newVoiceId);
      setNewName('');
      setNewVoiceId('default');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-bold mb-4">角色管理</h2>

      <div className="space-y-3 mb-6">
        <input
          type="text"
          placeholder="角色名称"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={newVoiceId}
          onChange={(e) => setNewVoiceId(e.target.value)}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="default">默认音色</option>
          <option value="female_young">年轻女性</option>
          <option value="female_mature">成熟女性</option>
          <option value="male_young">年轻男性</option>
          <option value="male_mature">成熟男性</option>
        </select>
        <button
          onClick={handleAdd}
          disabled={!newName.trim()}
          className="w-full px-4 py-2 bg-green-600 text-white rounded-lg disabled:opacity-50 hover:bg-green-700 transition-colors"
        >
          添加角色
        </button>
      </div>

      <div className="space-y-2">
        {characters.map((char) => (
          <div
            key={char.id}
            className="p-3 bg-gray-50 rounded-lg border hover:bg-gray-100 transition-colors"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="font-medium">{char.name}</p>
                <p className="text-xs text-gray-500">音色: {char.voiceId}</p>
              </div>
              <button
                onClick={() => deleteCharacter(char.id)}
                className="text-red-500 hover:text-red-700"
              >
                删除
              </button>
            </div>
          </div>
        ))}
      </div>

      {characters.length === 0 && (
        <p className="text-gray-500 text-center py-4">
          暂无角色，请添加角色以开始配音
        </p>
      )}
    </div>
  );
}
