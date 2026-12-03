import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Opens a creation dialog when the URL carries `?nouveau=1`, then removes the
 * parameter so a refresh or a shared link does not reopen it. Disabled for
 * roles that cannot create; the parameter is still cleaned up.
 */
export function useCreateParam(open: () => void, enabled = true) {
  const [searchParams, setSearchParams] = useSearchParams()
  const requested = searchParams.get('nouveau') === '1'

  useEffect(() => {
    if (!requested) return
    if (enabled) open()
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params)
        next.delete('nouveau')
        return next
      },
      { replace: true },
    )
    // `open` is a fresh closure each render; the parameter guard keeps this idempotent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requested, enabled, setSearchParams])
}
