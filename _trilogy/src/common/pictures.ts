// Keep an active transfer alive on slow connections. A stalled image must not
// hold the scene indefinitely. Once registered, the worker owns the retry.
export async function pictureBytes(url: string, controlled = false) {
  const deadlines = controlled ? [85000] : [9500, 18500]
  let reason = ''
  for (const [attempt, timeout] of deadlines.entries()) {
    const controller = new AbortController()
    const stop = () => controller.abort()
    let timer = setTimeout(stop, timeout)
    const end = performance.now() + (controlled ? 85000 : attempt ? 45000 : 30000)
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        cache: attempt ? 'reload' : controlled ? 'default' : 'no-cache',
      })
      if (response.status === 200 && response.body) {
        const reader = response.body.getReader()
        const chunks: BlobPart[] = []
        while (true) {
          clearTimeout(timer)
          timer = setTimeout(stop, Math.min(timeout, end - performance.now()))
          const part = await reader.read()
          if (part.done) break
          chunks.push(part.value)
        }
        return new Blob(chunks, { type: response.headers.get('content-type') || 'image/webp' })
      }
      reason = 'HTTP ' + response.status
      if (response.status < 500 && response.status !== 408) break
    } catch (error) {
      if (!(
        error instanceof TypeError ||
        (error instanceof DOMException && ['AbortError', 'TimeoutError', 'NetworkError'].includes(error.name))
      ))
        throw error
      reason = error.message
    } finally {
      clearTimeout(timer)
    }
  }
  throw new DOMException(url + ': ' + reason, 'EncodingError')
}
