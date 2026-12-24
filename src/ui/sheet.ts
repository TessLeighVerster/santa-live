/** One sheet at a time, sliding up from the bottom. A real dialog, so focus and Escape work by themselves. */
export const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<Record<string, unknown>> = {}, ...kids: (Node | string | null | undefined | false)[]): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) { if (v === undefined || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener); else if (k === 'class') e.className = String(v); else if (k in e && k !== 'list' && !k.includes('-')) (e as unknown as Record<string, unknown>)[k] = v; else e.setAttribute(k, String(v)) }
  for (const c of kids) if (c) e.append(c); return e
}
export const icon = (d: string) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.innerHTML = d; return s }
let open: HTMLDialogElement | null = null
export function sheet(title: string, ...body: (Node | string | null | false)[]) {
  open?.close()
  const close = h('button', { class: 'close glass', 'aria-label': 'Close', type: 'button' }, icon('<path d="M6 6l12 12M18 6L6 18"/>')), head = h('h2', { tabIndex: -1 }, title), panel = h('div', { class: 'panel glass' }, close, head, ...body), d = h('dialog', { class: 'sheet', 'aria-label': title }, panel)
  const shut = () => { d.classList.remove('on'); setTimeout(() => d.close(), 220) }
  close.addEventListener('click', shut); d.addEventListener('click', e => { if (e.target === d) shut() }); d.addEventListener('cancel', e => { e.preventDefault(); shut() }); d.addEventListener('close', () => { d.remove(); if (open === d) open = null })
  document.body.append(d); d.showModal(); open = d; requestAnimationFrame(() => d.classList.add('on')); head.focus({ preventScroll: true })
  return { panel, close: shut, el: d }
}
