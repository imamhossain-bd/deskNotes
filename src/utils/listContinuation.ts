import type { KeyboardEvent } from 'react';

/**
 * Handles Enter key inside a note textarea to auto-continue numbered lists (`1. `),
 * bullet lists (`- `, `* `, `• `), and markdown checkboxes (`- [ ] `).
 * Pressing Enter on an empty list item exits the list cleanly.
 */
export function handleListEnter(
  e: KeyboardEvent<HTMLTextAreaElement>,
  value: string,
  applyValue: (nextValue: string, nextCursorPos: number) => void
): void {
  if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) {
    return;
  }

  const target = e.currentTarget;
  const start = target.selectionStart;
  const end = target.selectionEnd;
  if (start !== end) return;

  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  const currentLine = value.slice(lineStart, start);

  // 1. Checkbox list: - [ ] item
  const checkboxMatch = currentLine.match(/^(\s*)-\s\[[ xX]\]\s(.*)$/);
  if (checkboxMatch) {
    e.preventDefault();
    const [, indent, body] = checkboxMatch;
    if (!body.trim()) {
      const next = value.slice(0, lineStart) + value.slice(start);
      applyValue(next, lineStart);
    } else {
      const insertion = `\n${indent}- [ ] `;
      const next = value.slice(0, start) + insertion + value.slice(end);
      applyValue(next, start + insertion.length);
    }
    return;
  }

  // 2. Numbered list: 1. item
  const numberedMatch = currentLine.match(/^(\s*)(\d+)\.\s(.*)$/);
  if (numberedMatch) {
    e.preventDefault();
    const [, indent, numStr, body] = numberedMatch;
    if (!body.trim()) {
      const next = value.slice(0, lineStart) + value.slice(start);
      applyValue(next, lineStart);
    } else {
      const nextNum = Number(numStr) + 1;
      const insertion = `\n${indent}${nextNum}. `;
      const next = value.slice(0, start) + insertion + value.slice(end);
      applyValue(next, start + insertion.length);
    }
    return;
  }

  // 3. Bullet list: - item / * item / • item
  const bulletMatch = currentLine.match(/^(\s*)([-*•])\s(.*)$/);
  if (bulletMatch) {
    e.preventDefault();
    const [, indent, bullet, body] = bulletMatch;
    if (!body.trim()) {
      const next = value.slice(0, lineStart) + value.slice(start);
      applyValue(next, lineStart);
    } else {
      const insertion = `\n${indent}${bullet} `;
      const next = value.slice(0, start) + insertion + value.slice(end);
      applyValue(next, start + insertion.length);
    }
  }
}
