<script setup>
import { computed, onMounted, ref, watch, nextTick } from 'vue'
import { FileText, Search, X, ChevronRight, Trash2 } from '@lucide/vue'
import { t } from './api'
import { search } from './library'

const props = defineProps(['recent', 'product'])
const emit = defineEmits(['close','clear'])
const dialog = ref(null)
const input = ref(null)
const term = ref('')
const active = ref(0)
const results = computed(() => {
  if (term.value.trim()) return search(term.value, props.product)
  return props.recent
})
function clearHistory() {
  emit('clear')
  input.value.focus()
}
function link(result) {
  return result.page.path + (result.section ? '/' + encodeURIComponent(result.section.id) : '')
}
function move(amount) {
  if (!results.value.length) return
  active.value = (active.value + results.value.length + amount) % results.value.length
  nextTick(() => dialog.value.querySelector('.selected')?.scrollIntoView({block: 'nearest'}))
}
function openSelected(event) {
  if (event.isComposing || !results.value[active.value]) return
  location.hash = link(results.value[active.value])
  emit('close')
}
onMounted(() => dialog.value.showModal())
watch([term, () => props.recent], () => { active.value = 0; dialog.value.querySelector('.results').scrollTop = 0 })
</script>

<template>
  <dialog class="library-dialog" ref="dialog" :aria-label="t('搜索文档','Search docs')" @cancel.prevent="emit('close')" @click.self="emit('close')">
    <div>
      <header>
        <Search :size="21" />
        <input ref="input" type="search" :aria-label="t('搜索文档','Search docs')" v-model="term" :placeholder="t('搜索 ' + product.name + ' 的文档', 'Search ' + product.name + ' docs')" autofocus
          @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" @keydown.enter.prevent="openSelected">
        <button :aria-label="t('关闭','Close')" class="icon" @click="emit('close')"><X :size="21"/></button>
      </header>
      <div v-show="results.length || term.trim()" class="results">
        <small v-if="results.length">
          {{ term.trim() ? t('找到 ' + results.length + ' 篇文档',results.length + ' results') : t('最近阅读','Recently viewed') }}
          <button class="clear" v-if="!term.trim()" @click="clearHistory"><Trash2 :size="14"/>{{ t('清空记录','Clear history') }}</button>
        </small>
        <div class="result" v-for="(result, i) in results" :key="result.page.path"
          :class="{ selected: active === i }" @mousemove="active = i">
          <a :href="link(result)" @click="emit('close')">
            <FileText :size="19"/>
            <div>
              <div class="result-name">{{ result.page.label }}<span v-if="result.section"> · {{ result.section.title }}</span></div>
              <p>{{ result.product.name }} · {{ result.snippet || result.page.title }}</p>
            </div>
            <ChevronRight :size="16"/>
          </a>
        </div>
        <div v-if="term.trim() && !results.length" class="empty">
          <Search :size="34"/>
          <h3>{{ t('未找到匹配的文档','No documents found') }}</h3>
          <p>{{ t('仅搜索 ' + product.name + ' 的文档，请尝试其他关键词。', 'Searching only ' + product.name + ' docs. Try another keyword.') }}</p>
        </div>
      </div>
      <footer v-if="results.length">↑ ↓ {{t('选择','Select')}} <span>Enter {{t('打开','Open')}}</span> Esc {{t('关闭','Close')}}</footer>
    </div>
  </dialog>
</template>

<style scoped>
dialog { width: min(620px, 94vw); margin: 12vh auto 0; max-height: 82dvh }
header, .result, a, .clear,footer { display: flex; align-items: center; gap: 12px }
header { padding: 16px 18px 16px 24px; border-bottom: 1px solid var(--line); color: var(--muted) }
header .icon { margin-left: auto }
input { border: none; outline: none; flex: 1; min-width: 0; color: var(--ink); font-size: 17px; background: transparent }
.clear { font-size: 13px; gap: 6px }
.results { padding: 10px; max-height: 56dvh; overflow: auto; overscroll-behavior: contain }
small { display: flex; align-items: center; justify-content: space-between; font-size: 13px; color: var(--muted); padding: 10px 15px }
.result { border-radius: 12px; padding: 0 13px; color: var(--muted); overflow-wrap: anywhere }
.result.selected, .result:has(:focus-visible), .result:hover { background: var(--selected) }
a { flex: 1; min-width: 0; padding: 12px 0 }
a > div { flex: 1; min-width: 0 }
a svg:last-child { margin-left: auto }
.result-name { font-size: 15px; color: var(--ink); font-weight: 550 }
.result-name span { font-weight: 400 }
.selected .result-name, .result:hover .result-name { color: var(--blue) }
p { white-space: nowrap; text-overflow: ellipsis; overflow: hidden; font-size: 13px; margin: 5px 0 0 }
.empty { text-align: center; color: var(--muted); padding: 4rem 6px }
.empty p { white-space: normal }
h3 { font-size: 17px; margin: 14px 0 7px }
footer { border-top: 1px solid var(--line); color: var(--muted); font-size: 12px; padding: 13px 25px; gap: 22px }
@media (max-width:760px) {
  dialog { margin-top: 5vh }
  footer { display: none }
  .results { max-height: 60dvh }
}
</style>
