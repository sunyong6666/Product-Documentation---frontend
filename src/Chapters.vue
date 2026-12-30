<script setup>
import { ref, computed, watch } from 'vue'
import { ChevronDown, BookOpen, SlidersHorizontal, Zap, Cable, Cpu, Blocks, Download, FileText } from '@lucide/vue'

const props = defineProps(['nodes','page','product','depth'])
const icons = { introduction: BookOpen, 'quick-start': Zap, controls: SlidersHorizontal, firmware: Download,
  '通信协议': Cable, 'AI 功能': Cpu, '设备接入': Blocks }
const expanded = ref(new Set())
const level = computed(() => props.depth || 0)
watch(() => props.page, page => {
  for (const node of props.nodes) {
    if (node.children && page.parents.includes(node.label)) expanded.value.add(node)
  }
}, { immediate: true })
function toggle(node) {
  if (expanded.value.has(node)) expanded.value.delete(node)
  else expanded.value.add(node)
}
</script>

<template>
  <ul class="chapters" :class="{ nested: level }">
    <li v-for="node in nodes" :key="node.id || node.label">
      <template v-if="node.children">
        <button @click="toggle(node)" :aria-expanded="expanded.has(node)">
          <component v-if="!level" :is="icons[node.label] || BookOpen" :size="17"/>
          {{ node.label }}<ChevronDown :size="15" :class="{ closed: !expanded.has(node) }"/>
        </button>
        <Chapters v-if="expanded.has(node)" :nodes="node.children" :depth="level + 1" :product="product" :page="page"/>
      </template>
      <a v-else :href="product.byId.get(node.id).path" :aria-current="node.id === page.id ? 'page' : null">
        <component v-if="!level" :is="icons[node.id] || FileText" :size="17" />
        {{ product.byId.get(node.id).label }}
      </a>
    </li>
  </ul>
</template>

<style scoped>
ul { list-style: none; padding: 0; margin: 0 }
li + li { margin-top: 3px }
a, button { display: flex; align-items: center; gap: 12px; padding: 11px 13px; border-radius: 9px; font-size: 15px; color: var(--text); line-height: 1.45; width: 100%; text-align: left }
button svg:last-child { margin-left: auto; transition: transform .2s }
button svg.closed { transform: rotate(-90deg) }
.nested { margin: 3px 0 5px 21px; border-left: 1px solid var(--line); padding-left: 9px }
.nested a, .nested button { font-size: 14px; padding: 9px 13px; color: var(--muted) }
button:hover, a:hover { background: var(--subtle); color: var(--blue) }
a[aria-current] { background: var(--selected); color: var(--blue); font-weight: 600 }
</style>
