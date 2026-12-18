let dictionary: Record<string, string> = {}
export function t(text: string) {
  return Object.hasOwn(dictionary, text) ? dictionary[text] : text
}
