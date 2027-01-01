<script setup>
import { computed, ref, nextTick, watch } from 'vue'
import { Search, X, RotateCcw, Check } from '@lucide/vue'
import { chapterIcons, defaultIcon } from './chapterIcons'
import groups from './chapterIcons.json'
import { api, t, lang } from './api'

const props = defineProps(['run'])
const emit = defineEmits(['message'])
const dialog = ref(null)
const grid = ref(null)
const item = ref(null)
const selected = ref(null)
const category = ref(null)
const query = ref('')
// 允许按设备手册中的常见用途查找，无需知道图标组件名。
const aliases = {
  Camera:'摄像头 摄影 拍照 镜头 webcam', Rocket:'快速开始 快速上手 quick start',
  Zap:'快速开始 电源 quick start', BookOpen:'产品介绍 概述 使用说明 introduction',
  Cpu:'芯片 AI 人工智能 主控', CircuitBoard:'开发板 主板 micro:bit',
  Cable:'通信协议 串口 接线 protocol UART', Radio:'传感器 信号 sensor',
  Download:'固件 烧录 更新 firmware', Plug:'设备接入 连接 connect',
  ScanFace:'人脸检测 face detection', ScanEye:'视觉检测 目标识别 vision'
}
const entries = groups.flatMap(group => Object.entries(group.icons).map(([id, zh]) => ({
  id, zh, en: id.replace(/([a-z])([A-Z0-9])/g, '$1 $2'), group: group.en, keywords: group.zh + group.en
})))
const normalized = value => value.toLowerCase().replace(/[\s_-]/g,'')
const results = computed(() => entries.filter(entry =>
  (!category.value || entry.group === category.value) &&
  normalized(entry.id + entry.zh + entry.keywords + (aliases[entry.id] || '')).includes(normalized(query.value))))
const current = computed(() => entries.find(e => e.id === selected.value))
const label = entry => entry[lang.value] || entry.en

async function open(node) {
  item.value = node
  selected.value = node.icon || null
  query.value = ''
  category.value = null
  await nextTick()
  dialog.value.showModal()
  grid.value.scrollTop = 0
}
watch([category,query], () => { if (grid.value) grid.value.scrollTop = 0 })
function save() {
  const target = item.value
  props.run(async () => {
    const result = await api('devices/'+target.device+'/nodes/'+target.id+'/icon', {icon:selected.value}, 'PUT')
    target.icon = result.icon
    dialog.value?.close()
    emit('message',t('目录图标已保存','Icon saved'))
  })
}
defineExpose({open})
</script>

<template>
  <dialog ref="dialog" class="picker" aria-labelledby="picker-title" @click.self="dialog.close()" @close="item=null">
    <section v-if="item">
      <header>
        <div>
          <h2 id="picker-title">{{ t('选择图标','Choose icon') }}</h2>
          <small>{{ label(item) }}</small>
        </div>
        <button class="icon" :aria-label="t('关闭','Close')" @click="dialog.close()"><X :size="20"/></button>
      </header>
      <div class="find">
        <Search :size="17"/>
        <input v-model="query" type="search" :placeholder="t('搜索图标，如相机、芯片、Rocket','Search icons by name')" :aria-label="t('搜索图标','Search icons')">
      </div>
      <nav :aria-label="t('图标分类','Icon categories')">
        <button :aria-pressed="!category" @click="category=null">{{ t('全部','All') }} {{ entries.length }}</button>
        <button v-for="group in groups" :key="group.en" :aria-pressed="category===group.en" @click="category=group.en">{{ label(group) }}</button>
      </nav>
      <div ref="grid" class="glyphs">
        <button v-for="entry in results" :key="entry.id" :title="label(entry)" :aria-pressed="selected===entry.id" @click="selected=entry.id">
          <component :is="chapterIcons[entry.id]" :size="23"/>
          <span>{{ label(entry) }}</span>
          <Check v-if="selected===entry.id" class="check" :size="13"/>
        </button>
        <p v-if="!results.length">{{ t('未找到图标，请更换关键词或分类。','Try another name or category.') }}</p>
      </div>
      <footer>
        <div class="sample"><component :is="chapterIcons[selected || defaultIcon(item)]" :size="19"/><span>{{ current ? label(current) : t('默认图标','Default') }}</span></div>
        <button class="action" :disabled="!selected" @click="selected=null"><RotateCcw :size="15"/>{{ t('恢复默认','Reset') }}</button>
        <button @click="dialog.close()">{{ t('取消','Cancel') }}</button>
        <button class="primary" :disabled="selected===(item.icon || null)" @click="save">{{ t('保存图标','Save icon') }}</button>
      </footer>
    </section>
  </dialog>
</template>

<style scoped>
.picker { width:min(690px,calc(100vw - 24px)); max-height:94dvh; padding:0; overflow:hidden }
section { display:flex; flex-direction:column; max-height:93dvh; padding:24px 24px 0; gap:16px; overflow:auto }
header, footer, .sample { display:flex; align-items:center; gap:10px }
header { justify-content:space-between }
header div,.sample { min-width:0 }
header small, .sample span, .glyphs span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; display:block; max-width:100% }
header small { margin-top:4px }
.find { position:relative; color:var(--muted) }
.find svg { position:absolute; left:14px; top:13px }
.manage .find input { background:var(--subtle); border-color:transparent; padding-left:40px; color:var(--ink) }
nav { display:flex; flex-wrap:wrap; gap:6px }
nav button { font-size:13px; padding:7px 11px; border-radius:20px; color:var(--text) }
button[aria-pressed=true] { color:var(--blue); background:var(--selected); font-weight:600 }
.glyphs { height:min(326px,43dvh); min-height:95px; display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:6px; align-content:start; overflow:auto; overscroll-behavior:contain; padding:6px }
.glyphs button { position:relative; display:flex; align-items:center; justify-content:center; flex-direction:column; gap:8px; padding:6px; border-radius:12px; height:74px; font-size:12px }
.glyphs button[aria-pressed=true] { box-shadow:inset 0 0 0 1px var(--blue) }
.glyphs p { grid-column:1/-1; text-align:center; padding-block:22px }
button[aria-pressed=false]:hover { background:var(--subtle); color:var(--blue) }
.check { position:absolute; top:6px; right:6px }
footer { padding:16px 0; border-top:1px solid var(--line); gap:20px }
.sample { color:var(--blue); flex:1 }
footer .primary { height:38px; padding-inline:16px }
@media(max-width:620px) {
  section { padding:16px 14px 0; gap:12px }
  .glyphs { height:min(358px,44dvh); grid-template-columns:repeat(4,minmax(0,1fr)); gap:4px }
  .glyphs button { height:66px; padding:3px }
  nav { flex-wrap:nowrap; overflow:auto; flex-shrink:0 }
  nav button { flex:none }
  footer { gap:12px; font-size:13px }
  .sample span,footer .action svg { display:none }
  footer .primary { padding-inline:11px }
}
</style>
