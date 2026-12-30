// The worker owns retries once it controls the page. A first visit can load
// the scene before registration finishes, so the same limit applies there.
export async function pictureBytes(url: string, controlled = false) {
  const deadlines = controlled ? [32000] : [9500, 18500]
  let reason = ''
  for (const [attempt, timeout] of deadlines.entries()) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(timeout),
        cache: attempt ? 'reload' : controlled ? 'default' : 'no-cache',
      })
      if (response.status === 200) return await response.blob()
      reason = 'HTTP ' + response.status
      if (response.status < 500 && response.status !== 408) break
    } catch (error) {
      if (!(
        error instanceof TypeError ||
        (error instanceof DOMException && ['AbortError', 'TimeoutError', 'NetworkError'].includes(error.name))
      ))
        throw error
      reason = error.message
    }
  }
  throw new DOMException(url + ': ' + reason, 'EncodingError')
}
