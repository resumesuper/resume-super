// Layout inserts and removes non-text spacers across pages. Offsets in the
// field's plain text stay valid across these changes and full editor redraws.
export type Caret = { anchor: number; focus: number }

export function readCaret(field: HTMLElement): Caret | undefined {
  const selection = getSelection()
  if (!selection || !field.contains(selection.anchorNode) || !field.contains(selection.focusNode)) return
  const range = new Range()
  function offset(node: Node, index: number) {
    range.selectNodeContents(field)
    range.setEnd(node, index)
    return range.toString().length
  }
  const anchor = offset(selection.anchorNode!, selection.anchorOffset)
  const focus = selection.isCollapsed ? anchor : offset(selection.focusNode!, selection.focusOffset)
  return { anchor, focus }
}

export function restoreCaret(field: HTMLElement, caret: Caret) {
  function point(offset: number): [Node, number] {
    const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode as Text
      if (offset <= node.length) return [node, offset]
      offset -= node.length
    }
    return [field, field.childNodes.length]
  }
  getSelection()?.setBaseAndExtent(...point(caret.anchor), ...point(caret.focus))
}
