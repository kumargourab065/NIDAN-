import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

const PLACEHOLDER_RE = /\{\{[a-zA-Z0-9_]+\}\}/g;

export const PlaceholderHighlighter = Extension.create({
  name: 'placeholderHighlighter',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('placeholderHighlighter'),
        props: {
          decorations(state) {
            const decorations: Decoration[] = [];
            state.doc.descendants((node, pos) => {
              if (!node.isText || !node.text) return;
              let match: RegExpExecArray | null;
              PLACEHOLDER_RE.lastIndex = 0;
              while ((match = PLACEHOLDER_RE.exec(node.text)) !== null) {
                decorations.push(
                  Decoration.inline(
                    pos + match.index,
                    pos + match.index + match[0].length,
                    { class: 'unresolved-placeholder' }
                  )
                );
              }
            });
            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },
});
