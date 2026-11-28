import { useEffect, useRef, useState } from 'react'

// Používá vestavěný BarcodeDetector, jinak knihovnu ZXing (načte se až při otevření skeneru).
export default function BarcodeScanner({ onDetect, onClose }) {
  const video = useRef(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let stop = false
    let stream
    let controls
    const done = (code) => { if (!stop) { stop = true; onDetect(code) } }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Kamera je dostupná jen na zabezpečené adrese (https nebo localhost). Zadej kód ručně.')
        return
      }
      try {
        if ('BarcodeDetector' in window) {
          const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] })
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
          video.current.srcObject = stream
          await video.current.play()
          const tick = async () => {
            if (stop) return
            try {
              const found = await det.detect(video.current)
              if (found[0]) return done(found[0].rawValue)
            } catch { /* další snímek */ }
            setTimeout(tick, 200)
          }
          tick()
        } else {
          const { BrowserMultiFormatReader } = await import('@zxing/browser')
          controls = await new BrowserMultiFormatReader().decodeFromVideoDevice(undefined, video.current, (result) => {
            if (result) done(result.getText())
          })
        }
      } catch (e) {
        setError(e?.name === 'NotAllowedError' ? 'Přístup ke kameře není povolený. Povol ho v nastavení prohlížeče.' : 'Kameru se nepodařilo spustit. Zadej kód ručně.')
      }
    }
    start()
    return () => {
      stop = true
      controls?.stop()
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [onDetect])

  return (
    <div className="scanner" role="dialog" aria-label="Skener čárového kódu">
      <video ref={video} muted playsInline />
      <div className="scanner-frame" aria-hidden="true" />
      <div className="scanner-bar">
        <span>{error || 'Namiř kameru na čárový kód'}</span>
        <button type="button" className="primary" onClick={onClose}>Zavřít</button>
      </div>
    </div>
  )
}
