import { useEffect, useState } from 'react'

// Vrací callback ref + šířku prvku. Funguje i když se prvek vykreslí až později.
export function useWidth(initial = 340) {
  const [el, setEl] = useState(null)
  const [w, setW] = useState(initial)
  useEffect(() => {
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [el])
  return [setEl, w]
}
