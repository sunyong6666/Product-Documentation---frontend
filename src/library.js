import { computed, ref, shallowRef, watch } from 'vue'
import { api, lang, t, offline, localizeHtml } from './api'

export const directory = shallowRef([])
const articles = shallowRef(new Map())
export const pending = ref(true)
export const failure = ref('')
let generation = 0
let loaded = ''
let offlineScript

async function sample() {
  offlineScript ||= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.onload = resolve
    script.onerror = reject
    script.src = './offline.js'
    document.head.append(script)
  })
  await offlineScript
  const data = structuredClone(window.offlineManuals)
  for (const product of data) {
    const pages = new Map(product.pages.map(p => [p.id,p]))
    function visit(nodes, parents) {
      for (const item of nodes) {
        if (item.children) {
          item.label = t(item.label, item.en)
          visit(item.children, [...parents,item.label])
        } else {
          const page = pages.get(item.id)
          Object.assign(page, { label: t(page.label,page.title), parents, language:'en' })
        }
      }
    }
    visit(product.tree, [])
  }
  return data
}

export async function loadLibrary(full = true, device = "") {
  const version = ++generation
  failure.value = ''
  const scope = lang.value + '/' + device
  if (full && loaded === scope) { pending.value = false; return true }
  pending.value = true
  try {
    if (!full && !offline) {
      const data = await api('directory?lang=' + lang.value)
      if (version !== generation) return false
      directory.value = data
      loaded = ''
      articles.value = new Map()
    } else {
      const data = offline ? await sample() : await api('catalog?lang=' + lang.value + (device ? '&device=' + encodeURIComponent(device) : ''))
      if (version !== generation) return false
      const records = new Map()
      for (const product of data) {
        product.byId = new Map(product.pages.map(page => [page.id, page]))
        for (const page of product.pages) {
          page.html = localizeHtml(page.html)
          records.set(page.path, { page, product })
        }
      }
      articles.value = records
      directory.value = data.map(p => ({ id:p.id, name:p.name, cover:p.cover, path:p.pages[0].path }))
      loaded = scope
    }
    return true
  } catch (err) {
    if (version === generation) failure.value = err.message || t('加载失败','Loading failed')
    return false
  } finally {
    if (version === generation) pending.value = false
  }
}

export function useRoute() {
  const hash = ref(location.hash)
  window.addEventListener('hashchange', () => { hash.value = location.hash })
  watch([hash,lang], ([path], previous) => {
    if (['#/admin','#/login'].includes(path)) {
      generation++
      loaded = ''
      articles.value = new Map()
      pending.value = false
      failure.value = ''
    } else if (!previous || previous[1] !== lang.value || !path.startsWith('#/docs/') || !loaded || previous[0]?.split('/')[2] !== path.split('/')[2]) {
      loadLibrary(!['', '#', '#/'].includes(path), path.split('/')[2])
    }
  }, { immediate:true })
  return computed(() => {
    if (['#/admin','#/login'].includes(hash.value)) return { manage:true }
    if (['', '#', '#/'].includes(hash.value)) return { home:true }
    const parts = hash.value.split('/')
    const record = parts.length <= 5 && articles.value.get(parts.slice(0, 4).join('/'))
    if (!record) return { missing:true }
    let anchor = ''
    try { anchor = decodeURIComponent(parts[4] || '') } catch { return { missing:true } }
    return { ...record, anchor }
  })
}

export function useRecent(route) {
  const limit = 15
  const key = 'icdocs.recent'
  const paths = ref([])
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(saved)) paths.value = saved.filter(path => typeof path === "string").slice(0, limit)
  } catch {}
  watch(paths, () => {
    try { localStorage.setItem(key, JSON.stringify(paths.value)) } catch {}
  })
  // 记录按设备展示和清空，离线示例也可能同时包含多个设备。
  function belongsToDevice(path) {
    return path.startsWith('#/docs/' + route.value.product.id + '/')
  }
  const items = computed(() => paths.value.filter(belongsToDevice).map(path => articles.value.get(path)).filter(Boolean))
  function save(path) {
    paths.value = [path, ...paths.value.filter(item => item !== path)].slice(0, limit)
  }
  return { items, save, clear: () => { paths.value = paths.value.filter(path => !belongsToDevice(path)) } }
}

function normalize(text) {
  return text.toLowerCase().normalize('NFKC').replace(/[-\s_:：.]/g, '')
}

export function search(query, product) {
  const term = normalize(query.trim())
  if (!term) return []
  const results = []
  for (const page of product.pages) {
    const titles = [page.title, page.label, page.id].map(normalize)
    const group = page.parents.some(name => normalize(name).includes(term))
    const section = page.sections.slice(1).find(s => normalize(s.title).includes(term))
    const body = page.sections.find(s => normalize(s.text).includes(term))
    const score = titles.includes(term) ? 5 : titles.some(t => t.includes(term)) ? 4
      : section ? 3 : group ? 2 : body ? 1 : 0
    if (!score) continue
    const target = score >= 4 || score === 2 ? null : section || body
    let snippet = page.title
    if (target) {
      const pos = target.text.toLowerCase().indexOf(query.trim().toLowerCase())
      const start = Math.max(0, pos - 28)
      snippet = (start ? '…' : '') + target.text.slice(start, start + 125)
    }
    results.push({ score, product, page, section: target?.id ? target : null, snippet })
  }
  return results.sort((a, b) => b.score - a.score)
}
