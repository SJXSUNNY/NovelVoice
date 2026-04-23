import { Mark, mergeAttributes } from '@tiptap/core';

export type ParagraphMarkType = 'narration' | 'dialogue' | 'unknown_dialogue';

export interface ParagraphMarkOptions {
  HTMLAttributes: Record<string, any>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    paragraphMark: {
      setParagraphMark: (type: ParagraphMarkType) => ReturnType;
      unsetParagraphMark: () => ReturnType;
      toggleParagraphMark: (type: ParagraphMarkType) => ReturnType;
    };
  }
}

export const ParagraphColors: Record<ParagraphMarkType, string> = {
  narration: '#22c55e',
  dialogue: '#3b82f6',
  unknown_dialogue: '#eab308',
};

export const ParagraphBgColors: Record<ParagraphMarkType, string> = {
  narration: 'rgba(34, 197, 94, 0.1)',
  dialogue: 'rgba(59, 130, 246, 0.1)',
  unknown_dialogue: 'rgba(234, 179, 8, 0.1)',
};

export const ParagraphMark = Mark.create<ParagraphMarkOptions, ParagraphMarkType>({
  name: 'paragraphMark',

  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  addAttributes() {
    return {
      type: {
        default: 'unknown_dialogue',
        parseHTML: (element) => element.getAttribute('data-paragraph-type'),
        renderHTML: (attributes) => ({
          'data-paragraph-type': attributes.type,
        }),
      },
      emotion: {
        default: 'neutral',
        parseHTML: (element) => element.getAttribute('data-emotion'),
        renderHTML: (attributes) => ({
          'data-emotion': attributes.emotion,
        }),
      },
      characterId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-character-id'),
        renderHTML: (attributes) => ({
          'data-character-id': attributes.characterId,
        }),
      },
      confidence: {
        default: 1.0,
        parseHTML: (element) => parseFloat(element.getAttribute('data-confidence') || '1.0'),
        renderHTML: (attributes) => ({
          'data-confidence': attributes.confidence.toString(),
        }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-paragraph-type]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const type = HTMLAttributes.type as ParagraphMarkType;
    const color = ParagraphColors[type] || ParagraphColors.unknown_dialogue;
    const bgColor = ParagraphBgColors[type] || ParagraphBgColors.unknown_dialogue;

    return [
      'span',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: 'paragraph-mark',
        style: `border-left: 3px solid ${color}; background-color: ${bgColor}; padding-left: 4px; margin-left: -4px;`,
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setParagraphMark:
        (type: ParagraphMarkType) =>
        ({ commands }) => {
          return commands.setMark(this.name, { type });
        },
      unsetParagraphMark:
        () =>
        ({ commands }) => {
          return commands.unsetMark(this.name);
        },
      toggleParagraphMark:
        (type: ParagraphMarkType) =>
        ({ commands }) => {
          return commands.toggleMark(this.name, { type });
        },
    };
  },
});
