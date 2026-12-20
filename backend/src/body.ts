/** Bound a body even without a truthful Content-Length. Never log its contents. */
export async function readLimited(
  message: Request | Response,
  maxBytes: number,
  signal?: AbortSignal,
): Promise<string> {
  const size = message.headers.get('Content-Length')
  if (!message.body || (size !== null && (!/^\d+$/.test(size) || Number(size) > maxBytes))) {
    throw new RangeError('Invalid size')
  }
  if (signal?.aborted) throw new Error('Body interrupted')
  const stream = message.body.getReader()
  const cancel = () => {
    void stream.cancel().catch(() => {})
  }
  signal?.addEventListener('abort', cancel, { once: true })
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let total = 0
  let text = ''
  try {
    while (true) {
      const { done, value } = await stream.read()
      if (signal?.aborted) throw new Error('Body interrupted')
      if (done) return text + decoder.decode()
      total += value.byteLength
      if (total > maxBytes) throw new RangeError('Body too large')
      text += decoder.decode(value, { stream: true })
    }
  } catch (error) {
    await stream.cancel().catch(() => {})
    throw error
  } finally {
    signal?.removeEventListener('abort', cancel)
    stream.releaseLock()
  }
}
