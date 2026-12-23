import { useEffect, useRef } from 'react';
import { Compartment, EditorState, StateEffect, StateField } from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  EditorView,
  WidgetType,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { HighlightStyle, bracketMatching, syntaxHighlighting } from '@codemirror/language';
import { cpp } from '@codemirror/lang-cpp';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { tags } from '@lezer/highlight';
import type { Collaborator, Language } from '../shared/types';

interface HighlightState {
  traceLine: number | null;
  errorLine: number | null;
  remoteCursors: Collaborator[];
}

const setHighlightsEffect = StateEffect.define<HighlightState>();

class RemoteCursorWidget extends WidgetType {
  constructor(
    readonly name: string,
    readonly color: string,
  ) {
    super();
  }

  toDOM() {
    const caret = document.createElement('span');
    caret.className = 'cm-remote-cursor-caret';
    caret.style.backgroundColor = this.color;
    const label = document.createElement('span');
    label.className = 'cm-remote-cursor-label';
    label.style.backgroundColor = this.color;
    label.textContent = this.name;
    caret.appendChild(label);
    return caret;
  }

  eq(other: RemoteCursorWidget) {
    return other.name === this.name && other.color === this.color;
  }

  ignoreEvent() {
    return true;
  }
}

const highlightField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decos, tr) {
    for (const effect of tr.effects) {
      if (effect.is(setHighlightsEffect)) {
        const { traceLine, errorLine, remoteCursors } = effect.value;
        const builder: Array<{ from: number; to: number; deco: Decoration }> = [];
        const doc = tr.state.doc;

        if (traceLine !== null && traceLine >= 1 && traceLine <= doc.lines) {
          const lineInfo = doc.line(traceLine);
          builder.push({
            from: lineInfo.from,
            to: lineInfo.from,
            deco: Decoration.line({ class: 'cm-active-trace-line' }),
          });
        }

        if (errorLine !== null && errorLine >= 1 && errorLine <= doc.lines) {
          const lineInfo = doc.line(errorLine);
          builder.push({
            from: lineInfo.from,
            to: lineInfo.from,
            deco: Decoration.line({ class: 'cm-error-line' }),
          });
        }

        for (const peer of remoteCursors) {
          if (peer.cursorLine >= 1 && peer.cursorLine <= doc.lines) {
            const lineInfo = doc.line(peer.cursorLine);
            const colOffset = Math.max(0, Math.min(peer.cursorCol - 1, lineInfo.length));
            const pos = lineInfo.from + colOffset;
            builder.push({
              from: pos,
              to: pos,
              deco: Decoration.widget({
                widget: new RemoteCursorWidget(peer.name, peer.color),
                side: 1,
              }),
            });
          }
        }

        builder.sort((a, b) => a.from - b.from || (a.deco.startSide - b.deco.startSide));
        return Decoration.set(builder.map((b) => b.deco.range(b.from, b.to)), true);
      }
    }
    return decos.map(tr.changes);
  },
  provide: (f) => EditorView.decorations.from(f),
});

const darkHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: '#93c5fd', fontWeight: '500' },
  { tag: [tags.name, tags.variableName], color: '#e2e8f0' },
  { tag: [tags.function(tags.variableName), tags.labelName], color: '#7dd3fc' },
  { tag: [tags.string, tags.special(tags.string)], color: '#86efac' },
  { tag: [tags.number, tags.bool, tags.null], color: '#fdba74' },
  { tag: [tags.comment], color: '#64748b', fontStyle: 'italic' },
  { tag: [tags.operator, tags.punctuation], color: '#94a3b8' },
  { tag: [tags.typeName, tags.className], color: '#c4b5fd' },
  { tag: [tags.meta], color: '#f9a8d4' },
]);

const lightHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: '#1d4ed8', fontWeight: '600' },
  { tag: [tags.name, tags.variableName], color: '#0f172a' },
  { tag: [tags.function(tags.variableName), tags.labelName], color: '#0369a1' },
  { tag: [tags.string, tags.special(tags.string)], color: '#047857' },
  { tag: [tags.number, tags.bool, tags.null], color: '#b45309' },
  { tag: [tags.comment], color: '#64748b', fontStyle: 'italic' },
  { tag: [tags.operator, tags.punctuation], color: '#475569' },
  { tag: [tags.typeName, tags.className], color: '#6d28d9' },
  { tag: [tags.meta], color: '#be185d' },
]);

function makeTheme(isDark: boolean) {
  return EditorView.theme(
    {
      '&': {
        backgroundColor: isDark ? '#0f172a' : '#ffffff',
        color: isDark ? '#e2e8f0' : '#0f172a',
      },
      '.cm-content': {
        caretColor: isDark ? '#60a5fa' : '#2563eb',
        paddingTop: '12px',
        paddingBottom: '24px',
      },
      '.cm-gutters': {
        backgroundColor: isDark ? '#0f172a' : '#f8fafc',
        color: isDark ? '#475569' : '#94a3b8',
        borderRight: isDark ? '1px solid #1e293b' : '1px solid #e2e8f0',
        minWidth: '48px',
        fontVariantNumeric: 'tabular-nums',
      },
      '.cm-activeLine': {
        backgroundColor: isDark ? 'rgba(30, 41, 59, 0.45)' : 'rgba(241, 245, 249, 0.7)',
      },
      '.cm-activeLineGutter': {
        backgroundColor: isDark ? 'rgba(30, 41, 59, 0.65)' : '#f1f5f9',
        color: isDark ? '#e2e8f0' : '#0f172a',
      },
      '.cm-selectionBackground, ::selection': {
        backgroundColor: isDark ? 'rgba(59, 130, 246, 0.35)' : 'rgba(37, 99, 235, 0.18)',
      },
      '.cm-cursor': {
        borderLeftColor: isDark ? '#60a5fa' : '#2563eb',
        borderLeftWidth: '2px',
      },
    },
    { dark: isDark },
  );
}

function getLangExtension(language: Language) {
  switch (language) {
    case 'python':
      return python();
    case 'javascript':
      return javascript();
    case 'cpp':
      return cpp();
  }
}

interface CodeEditorProps {
  value: string;
  language: Language;
  isDark: boolean;
  activeLine: number | null;
  errorLine: number | null;
  remoteCursors: Collaborator[];
  onChange: (nextValue: string) => void;
  onCursorChange: (line: number, col: number) => void;
  onRunShortcut: () => void;
  jumpToLineRequest?: { line: number; token: number } | null;
}

export function CodeEditor({
  value,
  language,
  isDark,
  activeLine,
  errorLine,
  remoteCursors,
  onChange,
  onCursorChange,
  onRunShortcut,
  jumpToLineRequest,
}: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const langCompartmentRef = useRef(new Compartment());
  const themeCompartmentRef = useRef(new Compartment());
  const syntaxCompartmentRef = useRef(new Compartment());
  const ariaCompartmentRef = useRef(new Compartment());
  const applyingExternalRef = useRef(false);
  const callbacksRef = useRef({ onChange, onCursorChange, onRunShortcut });
  callbacksRef.current = { onChange, onCursorChange, onRunShortcut };

  useEffect(() => {
    if (!hostRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        history(),
        drawSelection(),
        bracketMatching(),
        highlightActiveLine(),
        highlightField,
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              callbacksRef.current.onRunShortcut();
              return true;
            },
          },
          indentWithTab,
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        langCompartmentRef.current.of(getLangExtension(language)),
        themeCompartmentRef.current.of(makeTheme(isDark)),
        syntaxCompartmentRef.current.of(syntaxHighlighting(isDark ? darkHighlight : lightHighlight)),
        ariaCompartmentRef.current.of(
          EditorView.contentAttributes.of({ 'aria-label': `${language} code editor` }),
        ),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && !applyingExternalRef.current) {
            callbacksRef.current.onChange(update.state.doc.toString());
          }
          if (update.selectionSet && !applyingExternalRef.current) {
            const head = update.state.selection.main.head;
            const line = update.state.doc.lineAt(head);
            callbacksRef.current.onCursorChange(line.number, head - line.from + 1);
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external document updates (language switch, example load, remote edits)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      applyingExternalRef.current = true;
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
      applyingExternalRef.current = false;
    }
  }, [value]);

  // Update language mode and accessible label
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: [
        langCompartmentRef.current.reconfigure(getLangExtension(language)),
        ariaCompartmentRef.current.reconfigure(
          EditorView.contentAttributes.of({ 'aria-label': `${language} code editor` }),
        ),
      ],
    });
  }, [language]);

  // Update theme mode
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: [
        themeCompartmentRef.current.reconfigure(makeTheme(isDark)),
        syntaxCompartmentRef.current.reconfigure(syntaxHighlighting(isDark ? darkHighlight : lightHighlight)),
      ],
    });
  }, [isDark]);

  // Update active execution line, error line, and remote cursors
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: setHighlightsEffect.of({ traceLine: activeLine, errorLine, remoteCursors }),
    });
    if (activeLine !== null && activeLine >= 1 && activeLine <= view.state.doc.lines) {
      const lineInfo = view.state.doc.line(activeLine);
      view.dispatch({
        effects: EditorView.scrollIntoView(lineInfo.from, { y: 'center' }),
      });
    }
  }, [activeLine, errorLine, remoteCursors]);

  // Explicit jump-to-line (e.g. clicking compile error line)
  useEffect(() => {
    const view = viewRef.current;
    if (!view || !jumpToLineRequest) return;
    const targetLine = Math.max(1, Math.min(view.state.doc.lines, jumpToLineRequest.line));
    const lineInfo = view.state.doc.line(targetLine);
    view.dispatch({
      selection: { anchor: lineInfo.from },
      effects: EditorView.scrollIntoView(lineInfo.from, { y: 'center' }),
    });
    view.focus();
  }, [jumpToLineRequest]);

  return (
    <div
      ref={hostRef}
      data-testid="code-editor"
      className="h-full w-full overflow-hidden"
    />
  );
}
