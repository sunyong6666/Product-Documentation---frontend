<script setup>
import { computed, nextTick, ref, useId, watch } from 'vue'
import { Check, ChevronDown } from '@lucide/vue'

const props = defineProps({
  modelValue: String,
  label: String,
  options: { type: Array, required: true },
  compact: Boolean
})
const emit = defineEmits(['update:modelValue'])
const id = useId()
const current = computed(() => props.options.find(item => item.id === props.modelValue))
const root = ref(null)
const trigger = ref(null)
const list = ref(null)
const open = ref(false)
const active = ref(0)
const above = ref(false)
const height = ref(0)

function position() {
  const rect = trigger.value.getBoundingClientRect()
  const below = window.innerHeight - rect.bottom
  const top = rect.top - parseFloat(getComputedStyle(root.value).getPropertyValue('--header'))
  above.value = below < Math.min(320, props.options.length * 42 + 30) && top > below
  height.value = Math.max(52, (above.value ? top : below) - 18)
}
function dismiss(event) {
  if (!root.value.contains(event.target)) open.value = false
}
watch(open, (visible, _, cleanup) => {
  if (!visible) return
  document.addEventListener('pointerdown', dismiss, true)
  window.addEventListener('resize', position)
  window.addEventListener('scroll', position)
  cleanup(() => {
    document.removeEventListener('pointerdown', dismiss, true)
    window.removeEventListener('resize', position)
    window.removeEventListener('scroll', position)
  })
})
function highlight(index) {
  active.value = index
  nextTick(() => list.value?.children[index]?.scrollIntoView({ block:'nearest' }))
}
function toggle() {
  if (!open.value) {
    trigger.value.focus({preventScroll:true})
    position()
    highlight(Math.max(0, props.options.indexOf(current.value)))
  }
  open.value = !open.value
}
function select(item) {
  open.value = false
  if (item && item.id !== props.modelValue) emit('update:modelValue', item.id)
}
function navigate(event) {
  const key = event.key
  if (!open.value) {
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault()
      toggle()
    }
    return
  }
  const last = props.options.length - 1
  switch (key) {
    case 'ArrowUp': highlight(Math.max(0, active.value - 1)); break
    case 'ArrowDown': highlight(Math.min(last, active.value + 1)); break
    case 'Home': highlight(0); break
    case 'End': highlight(last); break
    case 'Enter': case ' ': select(props.options[active.value]); break
    case 'Escape': open.value = false; break
    default: return
  }
  event.preventDefault()
}
</script>

<template>
  <div ref="root" class="choice" :class="{compact}">
    <button ref="trigger" type="button" role="combobox" :aria-label="label"
      :aria-expanded="open" :aria-controls="id" :aria-activedescendant="open ? id+'-'+active : undefined"
      :disabled="!options.length" @click="toggle" @keydown="navigate" @blur="open=false">
      <i><slot/></i>
      <b :title="current?.name">{{ current?.short || current?.name || label }}</b>
      <ChevronDown class="chevron" :size="15"/>
    </button>
    <div v-show="open" ref="list" :id="id" role="listbox" :aria-label="label"
      :class="{above}" :style="{maxHeight: Math.min(height,320)+'px'}" @mousedown.prevent>
      <div v-for="(item,index) in options" :key="item.id" :id="id+'-'+index"
        role="option" :aria-selected="modelValue===item.id" :class="{active:active===index}"
        @pointermove="active=index" @click="select(item)">
        <b :title="item.name" :lang="compact ? item.id : undefined">{{ item.name }}</b>
        <Check v-if="modelValue===item.id" class="check" :size="16"/>
      </div>
    </div>
  </div>
</template>

<style scoped>
.choice { position:relative; min-width:0; font-size:14px; color:var(--text) }
button, [role=option], i { display:flex; align-items:center; gap:10px }
button {
  width:100%; min-height:48px; padding:7px 12px 7px 8px; border-radius:13px;
  background:var(--bg); border:1px solid var(--line);
  transition:background .16s, border-color .16s, box-shadow .16s;
}
i { justify-content:center; flex:none; width:30px; height:30px; background:var(--selected); color:var(--blue); border-radius:9px }
b { font-weight:550; overflow:hidden; white-space:nowrap; text-overflow:ellipsis }
.chevron { margin-left:auto; color:var(--muted); transition:transform .18s }
button:hover { border-color:var(--edge); color:var(--ink) }
button[aria-expanded=true] {
  background:var(--panel); border-color:color-mix(in srgb,var(--blue) 54%,var(--line));
  box-shadow:0 0 0 3px color-mix(in srgb,var(--blue) 10%,transparent);
}
[aria-expanded=true] .chevron { transform:rotate(180deg); color:var(--blue) }
[role=listbox] {
  position:absolute; z-index:3; top:calc(100% + 7px); width:100%; padding:5px;
  overflow:auto; overscroll-behavior:contain; scrollbar-width:thin;
  border:1px solid var(--line); background:var(--panel); border-radius:15px;
  box-shadow:0 12px 36px #08183221, 0 2px 7px #0818320b;
  transform-origin:top; animation:reveal .15s ease-out;
}
[role=listbox].above { top:auto; bottom:calc(100% + 7px); transform-origin:bottom }
[role=option] { justify-content:space-between; cursor:pointer; height:42px; padding:0 12px; border-radius:10px }
[role=option] b { font-weight:450 }
[role=option].active { background:var(--subtle) }
[aria-selected=true] { color:var(--blue) }
[aria-selected=true] b { font-weight:600 }
[aria-selected=true].active { background:var(--selected) }
.compact button { width:96px; min-height:36px; padding:0 9px; border-radius:20px; background:var(--subtle); border-color:transparent; gap:6px }
.compact button:is(:hover,[aria-expanded=true]) { color:var(--blue); background:var(--selected); box-shadow:none }
.compact b { flex:1; text-align:center }
.compact [role=option] { position:relative; padding-inline:32px }
.compact .check { position:absolute; right:10px; width:16px; height:16px }
.compact i { background:none; color:inherit; width:auto }
.compact [role=listbox] { width:164px; right:0; top:calc(100% + 10px) }
@keyframes reveal { from { opacity:0; transform:scale(.97) } }
@media(max-width:480px) {
  .compact button { width:36px; padding:0; justify-content:center }
  .compact button b, .compact .chevron { display:none }
}
</style>
