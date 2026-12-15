import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

function fakeReact() {
  return {
    createElement(type, props, ...children) { return { type, props, children } },
    useState(initial) { return [typeof initial === 'function' ? initial() : initial, () => {}] },
    useEffect() {},
    useMemo(fn) { return fn() },
    useRef(initial) { return { current: initial } },
    useCallback(fn) { return fn },
    Fragment: 'Fragment',
  }
}

test('client module registers its five slots with expected ids/keys', async () => {
  const source = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')
  let definition = null
  const sandbox = {
    window: { __ModuleLoader__: { load(value) { definition = value } } },
    fetch: async () => { throw new Error('offline in smoke test') },
    setTimeout, clearTimeout, setInterval, clearInterval, console, URL, Blob,
  }
  vm.runInNewContext(source, sandbox, { filename: 'client.js' })
  assert.ok(definition)
  assert.equal(definition.id, 'dsh-usage-info')
  const module = definition.factory(() => fakeReact())
  assert.deepEqual(Array.from(module.inject), ['slots', 'locale', 'layout'])

  const registered = []
  const cleanups = []
  const ctx = {
    locale: {
      bind() { return (key) => key },
      register() { return () => {} },
    },
    effect(fn) { const cleanup = fn(); if (typeof cleanup === 'function') cleanups.push(cleanup) },
    slots: {
      inject(owner, callback) { callback() },
      register(options, component) { registered.push(options); return () => {} },
    },
  }
  module.apply(ctx)
  assert.equal(registered.length, 5)
  assert.ok(registered.some((r) => r.name === 'sidebar.panellist' && r.id === 'usage-info' && r.order === 20))
  assert.ok(registered.some((r) => r.name === 'main' && r.key === 'usage-info'))
  assert.ok(registered.some((r) => r.name === 'sidebar.footer.action' && r.id === 'usage-info-balance'))
  assert.ok(registered.some((r) => r.name === 'conversation.chat.assistant-actions' && r.id === 'usage-info-turn-cost'))
  assert.ok(registered.some((r) => r.name === 'shell.overlay' && r.id === 'usage-info-sound-watcher'))
  for (const cleanup of cleanups.reverse()) cleanup()
})
