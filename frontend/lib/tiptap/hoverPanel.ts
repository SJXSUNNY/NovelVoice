import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export interface HoverPanelOptions {
  onShow: (props: { x: number; y: number; paragraphId: string }) => void;
  onHide: () => void;
}

export const HoverPanelExtension = Extension.create<HoverPanelOptions>({
  name: 'hoverPanel',

  addOptions() {
    return {
      onShow: () => {},
      onHide: () => {},
    };
  },

  addProseMirrorPlugins() {
    const { onShow, onHide } = this.options;
    let hoverTimeout: ReturnType<typeof setTimeout> | null = null;
    let currentHoveredMark: string | null = null;

    return [
      new Plugin({
        key: new PluginKey('hoverPanel'),
        props: {
          handleMouseOver: (view, event) => {
            const target = event.target as HTMLElement;
            const markElement = target.closest('[data-paragraph-type]') as HTMLElement;

            if (markElement && markElement.dataset.paragraphId) {
              if (hoverTimeout) {
                clearTimeout(hoverTimeout);
                hoverTimeout = null;
              }

              if (currentHoveredMark !== markElement.dataset.paragraphId) {
                currentHoveredMark = markElement.dataset.paragraphId;
                const rect = markElement.getBoundingClientRect();
                onShow({
                  x: rect.left,
                  y: rect.bottom + 8,
                  paragraphId: markElement.dataset.paragraphId,
                });
              }
            } else {
              currentHoveredMark = null;
              hoverTimeout = setTimeout(() => {
                onHide();
              }, 150);
            }

            return false;
          },
          handleMouseOut: (_view, event) => {
            const target = event.target as HTMLElement;
            if (!target.closest('[data-paragraph-type]')) {
              hoverTimeout = setTimeout(() => {
                onHide();
              }, 150);
            }
            return false;
          },
        },
      }),
    ];
  },
});
