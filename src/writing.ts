// These are editing prompts, never requirements. Inspect both languages
// regardless of the interface setting because many drafts mix the two.
export function writingHint(value: string) {
  const line = value.trim()
  if (!line) return
  if (
    /^(?:i (?:was |am )?)?(?:responsible for|helped (?:with|in)|worked on|tasked with|duties include[d]?|in charge of|involved in|bertanggung jawab (?:atas|untuk)|terlibat dalam|bertugas untuk|membantu dalam)\b/i.test(
      line,
    )
  )
    return 'Start with what you did. Choose a verb that describes your part, then say who benefited.'
  if (
    /\b(?:various tasks|a lot of|many things|many tasks|hard worker|team player|results[- ]oriented|berbagai tugas|banyak hal|pekerja keras|berorientasi (?:pada )?hasil)\b/i.test(
      line,
    )
  )
    return 'Replace a broad claim with a specific task, tool or result you can explain.'
  if (line.split(/\s+/, 36).length >= 36 || line.length > 260)
    return 'This line carries several ideas. Keep the main action and move a second result to another bullet.'
  if (line.split(/\s+/, 4).length <= 2)
    return 'Add context. What did you work on, and what changed for someone else?'
}
