<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { Moon, Sun, ArrowLeft, X, ZoomIn, ZoomOut } from '@lucide/vue'
import { useRoute, useRecent, loadLibrary, failure, pending } from './library'
import { t, lang, offline } from './api'
import Management from './Management.vue'
import { Globe } from '@lucide/vue'
import ChoiceMenu from './ChoiceMenu.vue'
import Home from './Home.vue'
import Reader from './Reader.vue'
import LibraryDialog from './LibraryDialog.vue'

function retry() {
  if (route.value.manage) location.hash = "#/"
  else loadLibrary(!route.value.home, location.hash.split('/')[2])
}
const route = useRoute()
const dark = ref(document.documentElement.dataset.theme === 'dark')
const recent = useRecent(route)
const searchOpen = ref(false)
const picture = ref(null)
const enlarged = ref(false)
const toast = ref('')
let timer

function changeTheme() {
  dark.value = !dark.value
  document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'
  try { localStorage.setItem('icdocs.theme', document.documentElement.dataset.theme) } catch {}
}

function message(text) {
  toast.value = text
  clearTimeout(timer)
  timer = setTimeout(() => { toast.value = '' }, 2000)
}

function zoom(image) {
  enlarged.value = false
  const preview = picture.value.querySelector('img')
  preview.src = image.src
  preview.alt = image.alt
  preview.style.setProperty('--image-width', Math.max(image.naturalWidth, 720) + 'px')
  picture.value.showModal()
}
async function toggleZoom() {
  enlarged.value = !enlarged.value
  await nextTick()
  const stage = picture.value.querySelector('.stage')
  stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2
  stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2
}
function openSearch() {
  if (route.value.product && !pending.value && !failure.value && !picture.value.open) searchOpen.value = true
}
function keydown(event) {
  if (route.value.product && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    openSearch()
  }
}
onMounted(() => window.addEventListener('keydown', keydown))
onUnmounted(() => window.removeEventListener('keydown', keydown))

watch([route,lang], ([current], [old]) => {
  const page = current.page
  const title = page ? page.label + ' · ' + route.value.product.name : current.manage ? t('文档管理','Management') : t('设备目录','Devices')
  document.title = title + ' - ICreateRobot ' + t('文档中心','Docs')
  if (page) recent.save(page.path)
  if (!old || page !== old.page) window.scrollTo(0, 0)
}, { immediate: true })
watch(route, () => {
  searchOpen.value = false
  picture.value?.close()
})
</script>

<template>
  <header class="topbar">
    <div class="bar-inner">
      <a class="brand" href="#/" :aria-label="t('ICreateRobot 文档中心首页','ICreateRobot Docs home')">
        <img :src="'./images/logo.png'" alt="ICreateRobot" width="2118" height="349">
        <span>{{ t('文档中心','Docs') }}</span>
      </a>
      <div class="actions">
        <ChoiceMenu compact v-model="lang" label="语言 / Language"
          :options="[{id:'zh',name:'简体中文',short:'中文'}, {id:'en',name:'English',short:'EN'}]">
          <Globe :size="18"/>
        </ChoiceMenu>
        <button class="icon" :aria-label="dark ? t('切换浅色模式','Switch to light mode') : t('切换深色模式','Switch to dark mode')" :title="dark ? t('浅色模式','Light mode') : t('深色模式','Dark mode')" @click="changeTheme">
          <Sun v-if="dark" :size="20" /><Moon v-else :size="20" />
        </button>
      </div>
    </div>
  </header>
  <Management v-if="route.manage && !offline" @message="message" />
  <main v-else-if="failure || route.manage" class="not-found">
    <p>{{ failure || t('请启动服务后登录','Start the service to sign in') }}</p>
    <button class="primary" @click="retry">{{ route.manage ? t('返回','Back') : t('重试','Retry') }}</button>
  </main>
  <main v-else-if="pending && !route.home" class="not-found">{{ t('正在加载…','Loading…') }}</main>
  <Home v-else-if="route.home" />
  <Reader v-else-if="route.page" @search="openSearch" :route="route" @message="message" @zoom="zoom" />
  <main v-else class="not-found">
    <h1>{{ t('找不到这篇文档','Document not found') }}</h1>
    <p>{{ t('链接可能已变更，可从设备目录重新选择文档。','Choose a document from the device directory.') }}</p>
    <a href="#/" class="primary"><ArrowLeft :size="18" />{{ t('返回设备目录','Back to devices') }}</a>
  </main>
  <LibraryDialog v-if="searchOpen && route.product" :product="route.product" :recent="recent.items.value" @close="searchOpen = false" @clear="recent.clear" />
  <dialog ref="picture" class="lightbox" :aria-label="t('图片预览','Image preview')" @click.self="picture.close()">
    <div class="stage" :class="{ enlarged }" @click.self="picture.close()">
      <img alt="" referrerpolicy="no-referrer" @click="toggleZoom">
    </div>
    <div class="lightbox-tools">
      <button class="icon" :aria-label="enlarged ? t('适应窗口','Fit to window') : t('放大图片','Zoom in')" @click="toggleZoom">
        <ZoomOut v-if="enlarged" :size="21"/><ZoomIn v-else :size="21"/>
      </button>
      <button class="icon" :aria-label="t('关闭预览','Close preview')" autofocus @click="picture.close()"><X :size="21"/></button>
    </div>
  </dialog>
  <div class="toast" role="status" v-if="toast">{{ toast }}</div>
</template>
