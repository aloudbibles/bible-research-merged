import React, { useLayoutEffect, useState } from 'react'
import * as ReactDOM from 'react-dom/client'
import './styles.css'

declare global {
  interface Window {
    __M1C_JS_READY?: boolean
    __M1C_MODULE_READY?: boolean
    __M1C_REACT_READY?: boolean
    __M1C_HTML_SCRIPT_READY?: boolean
    __M1C_DIAGNOSTIC_ERRORS?: string[]
  }
}

function M1CProbe() {
  const [cssStatus, setCssStatus] = useState('BRM-M1C-CSS-PENDING')

  useLayoutEffect(() => {
    const marker = document.getElementById('m1c-react-mounted')
    if (!marker) return

    const style = getComputedStyle(marker)
    const cssApplied =
      style.display === 'block' &&
      style.backgroundColor === 'rgb(19, 78, 74)'

    window.__M1C_REACT_READY = true
    setCssStatus(cssApplied ? 'BRM-M1C-CSS-READY' : 'BRM-M1C-CSS-MISMATCH')
  }, [])

  return (
    <main className="m1c-shell">
      <h1>Bible Research M1-C</h1>
      <div id="m1c-react-mounted" role="status">
        BRM-M1C-REACT-READY
      </div>
      <p id="m1c-js-status">BRM-M1C-JS-READY</p>
      <p id="m1c-css-status">{cssStatus}</p>
    </main>
  )
}

window.__M1C_MODULE_READY = true
window.__M1C_JS_READY = true
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <M1CProbe />
  </React.StrictMode>,
)
