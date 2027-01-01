// The page script has no build step to catch slips, so check that every function it calls and every element it looks up exists.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), js = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]

test('every function the page uses is defined, imported or built in', () => {
  const known = new Set(['if', 'for', 'while', 'switch', 'catch', 'return', 'function', 'async', 'await', 'import', 'typeof', 'of', 'in', 'super'])
  for (const m of js.matchAll(/(?:function|const|let|class)\s+([\w$]+)/g)) known.add(m[1])
  for (const m of js.matchAll(/import\s*{([^}]+)}/g)) for (const n of m[1].split(',')) known.add(n.trim().split(/\s+as\s+/).pop())
  for (const m of js.matchAll(/(?:const|let)\s+([^;\n]+)/g)) for (const n of m[1].matchAll(/(?:^|,\s*|{\s*|\[\s*)([\w$]+)(?=\s*[=,}\]])/g)) known.add(n[1])
  for (const m of js.matchAll(/\(([^()]*)\)\s*(?:=>|{)|\b([\w$]+)\s*=>/g)) for (const n of (m[1] ?? m[2]).matchAll(/[\w$]+/g)) known.add(n[0])
  const web = new Set(['addEventListener', 'matchMedia', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'fetch', 'atob', 'btoa', 'encodeURIComponent', 'decodeURIComponent', 'SpeechSynthesisUtterance', 'MutationObserver', 'File', 'Blob', 'Image', 'AudioContext', 'Path2D', 'dispatchEvent', 'createImageBitmap'])
  const code = js.replace(/^\s*\/\/.*$/gm, '').replace(/'(?:[^'\\\n]|\\.)*'/g, "''").replace(/ \/\/ .*$/gm, '')
  const lost = new Set(); for (const m of code.matchAll(/(?<![\w$.#-])([A-Za-z_$][\w$]*)\(/g)) if (!known.has(m[1]) && !web.has(m[1]) && !(m[1] in globalThis)) lost.add(m[1])
  // names handed over without being called, such as { length: lineLength }
  for (const m of code.replace(/`(?:[^`\\$]|\\.|\$(?!{))*`/g, '``').matchAll(/[{,(]\s*(?:[\w$]+:\s*)([A-Za-z_$][\w$]*)(?=\s*[,)}])/g)) if (!known.has(m[1]) && !web.has(m[1]) && !(m[1] in globalThis) && !/^(true|false|null|document|window|location|navigator|stage)$/.test(m[1])) lost.add(m[1])
  for (const css of ['var', 'calc', 'translate', 'rotate', 'scale', 'translateY', 'translateX', 'url', 'rgb']) lost.delete(css)
  assert.deepEqual([...lost], [])
})
test('every element the page looks up by id exists', () => {
  const ids = new Set([...html.matchAll(/\bid="([\w-]+)"/g)].map(m => m[1]))
  const lost = [...js.matchAll(/\$\('([\w-]+)'\)/g)].map(m => m[1]).filter(id => !ids.has(id))
  assert.deepEqual([...new Set(lost)], [])
})
