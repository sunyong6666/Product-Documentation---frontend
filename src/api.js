import { ref, watch } from 'vue'

export const offline = location.protocol === 'file:'
export const lang = ref('zh')
try { if (localStorage.getItem('icdocs.lang') === 'en') lang.value = 'en' } catch {}
watch(lang, value => {
  document.documentElement.lang = value === 'zh' ? 'zh-CN' : 'en'
  try { localStorage.setItem('icdocs.lang', value) } catch {}
}, { immediate: true })
export const t = (zh, en) => lang.value === 'zh' ? zh : en

export async function api(path, data, method = data === undefined ? 'GET' : 'POST') {
  const form = data instanceof FormData
  const res = await fetch('/api/' + path, {
    method, headers: form ? { 'X-Docs': '1' } : { 'X-Docs': '1', 'Content-Type': 'application/json' },
    body: form ? data : JSON.stringify(data),
  })
  if (!res.headers.get('content-type')?.includes('application/json'))
    throw Error(t('请启动资料平台服务', 'Start the documentation service'))
  const result = await res.json()
  if (!res.ok) {
    const error = Error(typeof result.detail === 'string' ? result.detail : t('请检查填写内容', 'Check the form fields'))
    error.status = res.status
    error.detail = result.detail
    throw error
  }
  return result
}
export function localizeHtml(html) {
  return t(html, html.replaceAll('lang="zh-CN" data-copy>复制代码', 'lang="en" data-copy>Copy code')
    .replaceAll('lang="zh-CN">原文缺少图片', 'lang="en">Missing image'))
}
