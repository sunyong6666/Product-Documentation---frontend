<script setup>
import { computed, ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { ArrowLeft, ArrowRight, ArrowUp, ChevronRight, List, ListTree, Link2, X, AlignLeft, Check, Search } from '@lucide/vue'
import { lang, t } from './api'
import Chapters from './Chapters.vue'
import './article.css'

const props = defineProps(['route'])
const emit = defineEmits(['zoom','message','search'])
const page = computed(() => props.route.page)
const product = computed(() => props.route.product)
const index = computed(() => product.value.pages.indexOf(page.value))
const previous = computed(() => product.value.pages[index.value - 1])
const next = computed(() => product.value.pages[index.value + 1])
const article = ref(null)
const sidebar = ref(null)
const outline = ref(null)
const drawer = ref(null)
const mode = ref('')
const heading = ref('')
const progress = ref(0)
const copied = ref(false)
let headings = []
let timer
let frame
function monitor() {
  frame = 0
  if (!article.value) return
  const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3
  const max = Math.max(document.documentElement.scrollHeight - innerHeight, 1)
  progress.value = Math.min(1, window.scrollY / max)
  const top = article.value.closest('main').getBoundingClientRect().top
  let current = ''
  for (const el of headings) {
    if (el.getBoundingClientRect().top > 175) break
    current = el.id
  }
  if (atEnd && top < 0 && headings.length) current = headings.at(-1).id
  heading.value = current
}
function queueMonitor() {
  if (!frame) frame = requestAnimationFrame(monitor)
}
function jump(anchor, smooth = false) {
  const el = headings.find(el => el.id === anchor)
  const behavior = smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant'
  if (el) el.scrollIntoView({ behavior })
  else {
    window.scrollTo({top:0, behavior})
    if (anchor) emit('message',t('未找到小节，已打开文章开头','Section unavailable. Showing the start of the article.'))
  }
}
function scrollToActive(panel) {
  const link = panel?.querySelector('[aria-current]')
  if (link) {
    const { top, bottom } = link.getBoundingClientRect()
    const box = panel.getBoundingClientRect()
    if (top < box.top || bottom > box.bottom) panel.scrollTop += top - box.top - 60
  }
}
watch(heading, () => scrollToActive(outline.value), { flush: 'post' })
async function loadPage() {
  await nextTick()
  if (!article.value) return
  headings = [...article.value.querySelectorAll('h2,h3,h4,h5,h6')]
  outline.value.scrollTop = 0
  scrollToActive(sidebar.value)
  jump(props.route.anchor)
  monitor()
}
async function showDrawer(view) {
  mode.value = view
  await nextTick()
  drawer.value.showModal()
  scrollToActive(drawer.value.querySelector('nav'))
}
function follow(event) {
  const link = event.target.closest('a')
  if (!link) return
  drawer.value.close()
  if (link.hash === location.hash) jump(props.route.anchor, true)
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const input = document.createElement('textarea')
    input.value = text
    document.body.append(input)
    input.select()
    let success = false
    try { success = document.execCommand('copy') } finally { input.remove() }
    if (!success) emit('message',t('无法复制，请手动选择内容','Copy failed. Select the text manually.'))
    return success
  }
}
async function share() {
  const suffix = heading.value ? '/' + encodeURIComponent(heading.value) : ''
  const url = new URL(page.value.path + suffix, location.href)
  if (await copy(url.href)) {
    copied.value = true
    emit('message', heading.value ? t('已复制小节链接','Section link copied') : t('已复制文章链接','Article link copied'))
    clearTimeout(timer)
    timer = setTimeout(() => { copied.value = false }, 1800)
  }
}
async function activate(event) {
  const el = event.target
  if (el.tagName === 'IMG') {
    event.preventDefault()
    emit('zoom', el)
  } else if (event.type === 'click' && el.matches('[data-copy]')) {
    if (await copy(el.closest('.code-block').querySelector('code').textContent)) {
      el.textContent = t('已复制','Copied')
      setTimeout(() => { el.textContent = t('复制代码','Copy code') }, 1800)
    }
  }
}
watch(() => props.route, (route, old) => {
  drawer.value?.close()
  copied.value = false
  if (route.page === old.page) jump(route.anchor, true)
  else loadPage()
})
onMounted(() => {
  loadPage()
  window.addEventListener('scroll', queueMonitor, {passive:true})
  window.addEventListener('resize', queueMonitor)
})
onUnmounted(() => {
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  window.removeEventListener('scroll', queueMonitor)
  window.removeEventListener('resize', queueMonitor)
})
</script>

<template>
  <div class="progress" :style="{transform: 'scaleX(' + progress + ')'}"></div>
  <div class="mobile-nav">
    <button class="action" @click="showDrawer('chapters')"><List :size="19" />{{ t('文档目录','Contents') }}</button>
    <button class="action" v-if="page.headings.length" @click="showDrawer('sections')">{{ t('本页内容','On this page') }}<ListTree :size="17" /></button>
  </div>
  <div class="reader" @click="follow">
    <aside ref="sidebar" class="sidebar">
      <a class="back" href="#/"><ArrowLeft :size="16" />{{ t('设备目录','Devices') }}</a>
      <div class="product-name">{{ product.name }}<small>{{ product.edition }}</small></div>
      <button class="search" :aria-label="t('搜索文档','Search docs')" @click="emit('search')">
        <Search :size="16"/>{{ t('搜索文档','Search docs') }}<kbd>Ctrl K</kbd>
      </button>
      <nav :aria-label="t('文档目录','Contents')"><Chapters :key="product.id + lang" :nodes="product.tree" :product="product" :page="page"/></nav>
    </aside>
    <main class="content">
      <div class="crumbs">
        <a href="#/">{{ t('设备目录','Devices') }}</a><ChevronRight :size="14"/>
        <a :href="product.pages[0].path">{{ product.name }}</a>
        <template v-for="parent in page.parents" :key="parent"><ChevronRight :size="14"/><span>{{ parent }}</span></template>
        <ChevronRight :size="14"/><span>{{ page.label }}</span>
      </div>
      <div class="article-title">
        <h1 :lang="page.language">{{ page.title }}</h1>
        <div class="tools">
          <button class="icon" :aria-label="t('复制链接','Copy link')" :title="t('复制当前阅读位置链接','Copy link to current section')" @click="share">
            <Check :size="19" v-if="copied"/><Link2 v-else :size="19"/>
          </button>
        </div>
      </div>
      <p v-if="page.language !== lang" class="fallback">暂无中文版本，当前显示英文原文。</p>
      <article :lang="page.language" ref="article" class="prose"
        @click="activate" @keydown.enter="activate" @keydown.space="activate" v-html="page.html"></article>
      <nav class="turn-pages" :aria-label="t('翻页','Navigation')">
        <a v-if="previous" :href="previous.path"><ArrowLeft :size="18"/><div><small>{{ t('上一篇','Previous') }}</small>{{ previous.label }}</div></a>
        <a v-if="next" :href="next.path" class="forward"><div><small>{{ t('下一篇','Next') }}</small>{{ next.label }}</div><ArrowRight :size="18"/></a>
        <a v-else class="forward" href="#/">{{ t('返回设备目录','Back to devices') }}<ArrowRight :size="18"/></a>
      </nav>
    </main>
    <aside ref="outline" class="outline">
      <template v-if="page.headings.length">
        <h3><AlignLeft :size="16" />{{ t('本页内容','On this page') }}</h3>
        <nav :aria-label="t('本页内容','On this page')">
          <a :href="page.path" :aria-current="!heading ? 'location' : null">{{ page.title }}</a>
          <a v-for="item in page.headings" :key="item.id" :style="{ '--level':item.level }"
            :href="page.path + '/' + encodeURIComponent(item.id)" :aria-current="item.id === heading ? 'location' : null">{{ item.title }}</a>
        </nav>
      </template>
      <template v-else>
        <h3><AlignLeft :size="16" />{{ t('相关章节','Related articles') }}</h3>
        <nav :aria-label="t('相关章节','Related articles')">
          <a v-for="item in product.pages.filter(other => other.parents.at(-1) === page.parents.at(-1) && other !== page).slice(0,5)" :key="item.id" :href="item.path">{{ item.label }}</a>
        </nav>
      </template>
      <a v-if="progress > 0.08" class="back" :href="page.path"><ArrowUp :size="15"/>{{ t('返回顶部','Back to top') }}</a>
    </aside>
    <dialog class="drawer" ref="drawer" @click.self="drawer.close()" :aria-label="mode === 'chapters' ? t('文档目录','Contents') : t('本页内容','On this page')">
      <div class="drawer-header">
        <strong>{{ mode === 'chapters' ? product.name : t('本页内容','On this page') }}</strong>
        <button class="icon" :aria-label="t('关闭目录','Close menu')" @click="drawer.close()"><X :size="20"/></button>
      </div>
      <nav v-if="mode === 'chapters'">
        <button class="search" @click="drawer.close(); emit('search')">
          <Search :size="16"/>{{ t('搜索文档','Search docs') }}
        </button>
        <a class="back" href="#/"><ArrowLeft :size="16"/>{{ t('设备目录','Devices') }}</a>
        <Chapters :nodes="product.tree" :product="product" :page="page"/>
      </nav>
      <nav v-else class="outline-mobile">
        <a :href="page.path" :aria-current="!heading ? 'location' : null">{{ page.title }}</a>
        <a v-for="item in page.headings" :key="item.id" :style="{ '--level':item.level }"
          :href="page.path + '/' + encodeURIComponent(item.id)" :aria-current="item.id === heading ? 'location' : null">{{ item.title }}</a>
      </nav>
    </dialog>
  </div>
</template>

<style scoped>
.fallback { font-size: 13px; line-height: 1.5; color: var(--muted); margin: -8px 0 24px }
.reader { overflow-wrap: anywhere }
.progress { position: fixed; z-index: 11; top: calc(var(--header) - 2px); width: 100%; height: 2px; background: var(--blue); transform-origin: left center }
.reader { display: grid; grid-template-columns: minmax(225px, 18%) minmax(0, 800px) minmax(176px, 17%); gap: clamp(30px,4.2vw,90px); justify-content: space-between; width: min(calc(100% - 84px),1480px); margin-inline: auto }
.sidebar, .outline { position: sticky; top: var(--header); height: fit-content; max-height: calc(100dvh - var(--header)); overflow-y: auto; scrollbar-width: thin; padding-block: 36px 60px; scrollbar-color: var(--edge) transparent }
.sidebar { padding-right: 18px; border-right: 1px solid var(--line); min-height: calc(100dvh - var(--header)) }
.back { font-size: 14px; display: flex; align-items: center; width: fit-content; gap: 7px; color: var(--muted); margin: 0 0 28px 10px }
.back:hover, .crumbs a:hover { color: var(--blue) }
.product-name { font-size: 17px; margin: 0 0 18px 11px; font-weight: 650 }
.product-name small { font-weight: 500; display: block; color: var(--muted); font-size: 13px; margin-top: 4px }
.content { padding: 36px 0 78px; min-width: 0 }
.crumbs { display: flex; align-items: center; gap: 8px; color: var(--muted); font-size: 13px; line-height: 20px; flex-wrap: wrap }
.crumbs span:last-child { color: var(--text) }
.article-title { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin: 26px 0 24px; overflow-wrap: anywhere }
.article-title h1 { font-size: clamp(32px, 2.95vw, 42px); line-height: 1.16; letter-spacing: -.04em; font-weight: 700 }
.tools { display: flex; gap: 4px; margin-top: 5px; color: var(--muted) }
.outline { padding-top: 39px }
.outline h3 { font-size: 14px; margin-bottom: 16px; display: flex; align-items: center; gap: 8px }
.outline nav a, .outline-mobile a { display: block; border-left: 2px solid var(--line); padding: 7px 0 7px calc(15px + (var(--level, 2) - 2) * 10px); line-height: 1.55; font-size: 14px; color: var(--muted); overflow-wrap: anywhere }
.outline nav a:hover, .outline-mobile a:hover { color: var(--ink) }
.outline nav [aria-current], .outline-mobile a[aria-current] { color: var(--blue); border-color: currentColor; font-weight: 550 }
.outline .back { margin: 22px 0 0 14px; font-size: 13px }
.turn-pages { display: flex; gap: 12px; margin-top: 52px; border-top: 1px solid var(--line); padding-top: 26px }
.turn-pages a { display: flex; flex: 1; align-items: center; gap: 14px; padding: 18px 20px; border: 1px solid var(--line); border-radius: 14px; font-size: 15px; color: var(--text); font-weight: 550; max-width: 50%; background: var(--panel) }
.turn-pages .forward { justify-content: flex-end; text-align: right; margin-left: auto }
.turn-pages a:hover { color: var(--blue); border-color: currentColor }
.turn-pages small { display: block; font-size: 13px; color: var(--muted); margin-bottom: 5px; font-weight: 400 }
.mobile-nav { display: none }
.drawer { margin: 0; border: 0; border-radius: 0 18px 18px 0; width: min(86vw,370px); height: 100dvh; max-height: none; overflow: hidden }
.drawer-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 14px 16px 23px; border-bottom: 1px solid var(--line) }
.drawer nav { padding: 20px 14px 55px; max-height: calc(100dvh - 67px); overflow-y: auto }
.drawer .back { margin-bottom: 18px }
.drawer .outline-mobile { padding-left: 28px }
.outline-mobile a { padding-block: 11px; font-size: 15px }
@media(max-width:1150px) {
  .reader { grid-template-columns: 216px minmax(0,1fr) 158px; gap: 26px; width: calc(100% - 48px) }
  .sidebar { padding-right: 12px }
  .outline nav a { font-size: 13px }
}
@media(max-width:960px) {
  .mobile-nav { display: flex; align-items: center; justify-content: space-between; padding: 0 var(--pad); border-bottom: 1px solid var(--line); background: var(--panel); height: 45px; position: sticky; top: var(--header); z-index: 5 }
  .mobile-nav button { color: var(--muted); font-size: 13px }
  .reader { display: block; width: min(calc(100% - 2 * var(--pad)),780px) }
  .outline, .sidebar { display: none }
  .content { padding-top: 24px }
  .article-title { margin: 20px 0 }
  .article-title h1 { font-size: 30px }
  .tools { margin-top: 0 }
  .turn-pages a { gap: 6px; padding: 14px 10px; font-size: 14px }
  .crumbs { font-size: 12px; gap: 4px }
  .crumbs > :first-child, .crumbs > :nth-child(2) { display: none }
}
</style>
