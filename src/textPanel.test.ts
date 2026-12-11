import { afterEach, expect, it } from 'vitest'
import { leaveTextPanelOnEscape } from './textPanel'

let stop = () => {}

afterEach(() => {
  stop()
  document.body.innerHTML = ''
})

const press = (key: string) => window.dispatchEvent(new KeyboardEvent('keydown', { key }))

it('rend le focus au jeu sur Échap, et sur elle seule', () => {
  document.body.innerHTML = '<div id="seo-content"><a href="/profil/">Profil</a></div>'
  stop = leaveTextPanelOnEscape()
  const link = document.querySelector('a')!
  link.focus()

  press('Enter')
  expect(document.activeElement).toBe(link)
  press('Escape')
  expect(document.activeElement).not.toBe(link)
})

it('ne touche pas au focus posé ailleurs', () => {
  document.body.innerHTML = '<button>Jeu</button>'
  stop = leaveTextPanelOnEscape()
  const button = document.querySelector('button')!
  button.focus()

  press('Escape')
  expect(document.activeElement).toBe(button)
})
