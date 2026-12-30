<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { ArrowUpDown } from '@lucide/vue'
import { Plus, Folder, FileText, Pencil, Monitor, ArrowUpRight, ArrowLeft, ArrowUp, ArrowDown, Trash2, RotateCcw, Image, List } from '@lucide/vue'
import { api, t, lang } from './api'
import Pictures from './Pictures.vue'
import Versions from './Versions.vue'
import ChoiceMenu from './ChoiceMenu.vue'

const props = defineProps(['run'])
const emit = defineEmits(['message'])
const data = ref({devices:[], nodes:[]})
const deviceId = ref('')
const selected = ref('')
const form = ref(null)
const view = ref('contents')
const orderDialog = ref(null)
const draft = ref([])
const changed = computed(() => draft.value.some((item,i) => item.id !== data.value.devices[i]?.id))
function openOrder() {
  draft.value = [...data.value.devices]
  orderDialog.value.showModal()
  orderDialog.value.querySelector('ol').scrollTop = 0
}
async function shiftDevice(index, step) {
  const [item] = draft.value.splice(index,1)
  draft.value.splice(index+step,0,item)
  await nextTick()
  orderDialog.value.querySelectorAll('li')[index+step].scrollIntoView({block:'nearest'})
}
function saveOrder() {
  props.run(async () => {
    const before = data.value.devices.map(d=>d.id)
    const after = draft.value.map(d=>d.id)
    await api('directory/order',{before,after},'PUT')
    data.value.devices = [...draft.value]
    orderDialog.value.close()
    emit('message',t('首页排序已保存','Home order saved'))
  })
}
const children = computed(() => nodes.value.filter(n=>n.parent===(selected.value || null)))
const trash = computed(() => (data.value.trash || []).filter(n=>n.device===deviceId.value))
function move(index, step) {
  props.run(async () => {
    const before = children.value.map(n=>n.id)
    const after = before.slice()
    after.splice(index+step,0,after.splice(index,1)[0])
    await api('devices/'+deviceId.value+'/order',{parent:selected.value||null,before,after},'PUT')
    await refresh()
    emit('message',t('排序已保存','Order saved'))
  })
}
function archive(item,restore=false) {
  const title = label(item)
  if (!restore && !confirm(t('将「'+title+'」及下级内容移入回收站？阅读页将同步隐藏。','Move '+title+' and all descendants to trash? This hides them from readers.'))) return
  props.run(async () => {
    await api('devices/'+deviceId.value+'/trash/'+item.id+'?restore='+restore,{},'PUT')
    await refresh()
    if (restore) choose(deviceId.value,item.parent || '')
    emit('message',restore ? t('已恢复','Restored') : t('已移入回收站','Moved to trash'))
  })
}
const device = computed(() => data.value.devices.find(d => d.id === deviceId.value))
const nodes = computed(() => data.value.nodes.filter(n => n.device === deviceId.value))
const node = computed(() => nodes.value.find(n => n.id === selected.value))
const label = n => n[lang.value] || n.en
const tree = computed(() => {
  function walk(parent, path) {
    return nodes.value.filter(n => n.parent === parent).flatMap(n => [
      {...n, path}, ...(n.kind==='folder' ? walk(n.id,[...path,n.id]) : [])
    ])
  }
  return walk(null,[])
})
const parents = computed(() => tree.value.filter(n => n.kind==='folder' && n.id !== form.value.id && !n.path.includes(form.value.id)))
const names = computed(() => ({device:t('设备','Device'), folder:t('目录','Folder'), article:t('文章','Article')}))
async function refresh() {
  data.value = await api('workspace')
  if (!device.value) choose(data.value.devices[0]?.id)
}
function choose(id, key='') {
  deviceId.value = id
  view.value = 'contents'
  selected.value = key
  form.value = null
}
function create(kind, existing) {
  const parent = node.value?.kind==='folder' ? node.value.id : node.value?.parent || null
  const position = Math.min(999999, Math.max(0,...nodes.value.filter(n=>n.parent===parent).map(n=>n.position))+10)
  form.value = {kind, en:'', zh:'', parent, position, ...existing}
}
function save() {
  props.run(async () => {
    const {id, kind, en, zh, parent, position} = form.value
    const isDevice = kind === 'device'
    const endpoint = isDevice ? 'devices' : 'devices/' + deviceId.value + '/nodes'
    const body = isDevice ? {en,zh} : {kind,en,zh,parent,position}
    const result = await api(endpoint+(id ? '/'+id : ''), body, id ? 'PUT':'POST')
    const key = id || result.id
    await refresh()
    if (isDevice) choose(key)
    else choose(deviceId.value,key)
    emit('message', t('已保存','Saved'))
  })
}
function visibility() {
  props.run(async () => {
    await api('devices/'+deviceId.value+'/visibility?visible='+ !device.value.visible, {}, 'PUT')
    await refresh()
    emit('message', device.value.visible ? t('已公开','Published') : t('已下架','Hidden'))
  })
}
onMounted(() => props.run(refresh))
</script>

<template>
  <div class="columns">
    <aside class="panel navigator">
      <div class="row between device-heading">
        <h2>{{ t('设备目录','Devices') }}</h2>
        <div class="row">
          <button class="action" @click="openOrder"><ArrowUpDown :size="15"/>{{ t('首页排序','Home order') }}</button>
          <button class="action" @click="create('device')"><Plus :size="16"/>{{ t('创建设备','New device') }}</button>
        </div>
      </div>
      <dialog ref="orderDialog" class="device-order" aria-labelledby="order-title" @click.self="orderDialog.close()">
        <form @submit.prevent="saveOrder">
          <header>
            <h2 id="order-title">{{ t('首页设备排序','Home device order') }}</h2>
            <p>{{ draft.length < 2 ? t('添加第二台设备后即可调整顺序。','Add another device to reorder.')
              : t('用箭头调整顺序。未公开的设备会保留位置。','Use the arrows to reorder. Hidden devices keep their place.') }}</p>
          </header>
          <ol>
            <li v-for="(item,i) in draft" :key="item.id">
              <small>{{ i+1 }}</small>
              <img :src="item.cover" alt="" width="36" height="36">
              <div>{{ label(item) }}<small v-if="!item.visible">{{ t('未公开','Hidden') }}</small></div>
              <button type="button" class="icon" :disabled="!i" :aria-label="t('上移','Move up')+' '+label(item)" @click="shiftDevice(i,-1)"><ArrowUp :size="17"/></button>
              <button type="button" class="icon" :disabled="i===draft.length-1" :aria-label="t('下移','Move down')+' '+label(item)" @click="shiftDevice(i,1)"><ArrowDown :size="17"/></button>
            </li>
          </ol>
          <footer>
            <button type="button" @click="orderDialog.close()">{{ t('取消','Cancel') }}</button>
            <button class="primary" :disabled="!changed">{{ t('保存排序','Save order') }}</button>
          </footer>
        </form>
      </dialog>
      <ChoiceMenu :label="t('选择设备','Select device')" :model-value="deviceId"
        :options="data.devices.map(d => ({id:d.id, name:label(d)}))" @update:model-value="choose($event)">
        <Monitor :size="17"/>
      </ChoiceMenu>
      <template v-if="device">
        <nav class="tree">
          <button @click="choose(deviceId)" :aria-pressed="!selected && !form"><Monitor :size="16"/>{{ label(device) }}</button>
          <button v-for="item in tree" :key="item.id" :style="{paddingLeft:22+item.path.length*16+'px'}"
            @click="choose(deviceId,item.id)" :aria-pressed="selected===item.id && !form">
            <component :is="item.kind==='folder'?Folder:FileText" :size="16"/>{{ label(item) }}
            <small v-if="item.kind==='article'">{{ item.has_zh ? 'EN · 中' : item.has_en ? 'EN' : '—' }}</small>
          </button>
        </nav>
      </template>
    </aside>
    <form v-if="form" class="panel stack" @submit.prevent="save">
      <h2>{{ form.id ? t('编辑','Edit ') : t('新建','New ') }}{{ names[form.kind] }}</h2>
      <label>{{ t('英文名称','English name') }}<input required v-model.trim="form.en" maxlength="150"></label>
      <label>{{ t('中文名称（可选）','Chinese name (optional)') }}<input v-model.trim="form.zh" maxlength="150"></label>
      <template v-if="form.kind!=='device'">
        <label>{{ t('上级目录','Parent folder') }}
          <select v-model="form.parent">
            <option :value="null">{{ t('根目录','Root') }}</option>
            <option v-for="folder in parents" :key="folder.id" :value="folder.id">{{ '— '.repeat(folder.path.length) + label(folder) }}</option>
          </select>
        </label>
        <label>{{ t('排序（数字小的在前）','Order (lowest first)') }}<input required type="number" min="0" max="999999" v-model.number="form.position"></label>
      </template>
      <p v-if="form.id">{{ t('保存后，已公开的名称和目录会同步更新。','Saving immediately updates published names and navigation.') }}</p>
      <div class="row"><button class="primary">{{ t('保存','Save') }}</button><button type="button" @click="form=null">{{ t('取消','Cancel') }}</button></div>
    </form>
    <section v-else-if="device" class="panel stack">
      <div class="row between">
        <div>
          <small>{{ names[node?.kind || 'device'] }} · {{ device.visible ? t('设备已公开','Public device') : t('设备未公开','Hidden device') }}</small>
          <h2>{{ label(node || device) }}</h2>
        </div>
        <button class="action" @click="create(node?.kind || 'device',node || device)"><Pencil :size="15"/>{{ t('编辑','Edit') }}</button>
      </div>
      <button v-if="node" class="action up" @click="choose(deviceId,node.parent || '')"><ArrowLeft :size="15"/>{{ t('返回上级目录','Parent folder') }} · {{ label(nodes.find(n=>n.id===node.parent) || device) }}</button>
      <Versions v-if="node?.kind==='article'" :key="node.id" :node="node" :device="device" :run="run" :refresh="refresh" @message="emit('message',$event)"/>
      <template v-else>
        <div v-if="!node" class="row between overview">
          <small>{{ nodes.filter(n=>n.has_en).length }} {{ t('篇英文','English') }} · {{ nodes.filter(n=>n.has_zh).length }} {{ t('篇中文','Chinese') }}</small>
          <div class="row">
            <a v-if="device.visible && tree.some(n=>n.has_en)" :href="'#/docs/'+deviceId+'/'+tree.find(n=>n.has_en).id" class="action">{{ t('打开阅读页','Read manual') }}<ArrowUpRight :size="15"/></a>
            <button :class="device.visible ? 'secondary':'primary'" @click="visibility">{{ device.visible ? t('下架设备','Hide device') : t('公开设备','List device') }}</button>
          </div>
        </div>
        <nav class="row folder-tabs">
          <button class="action" :aria-pressed="view==='contents'" @click="view='contents'"><List :size="16"/>{{ t('目录内容','Contents') }}</button>
          <button class="action" :aria-pressed="view==='images'" @click="view='images'"><Image :size="16"/>{{ t('图片 img','Images') }}</button>
          <button v-if="!node" class="action" :aria-pressed="view==='trash'" @click="view='trash'"><Trash2 :size="15"/>{{ t('回收站','Trash') }} ({{ trash.length }})</button>
        </nav>
        <Pictures v-if="view==='images'" :device="deviceId" :parent="selected" :run="run" @message="emit('message',$event)"/>
        <div v-else-if="view==='trash'">
          <p v-if="!trash.length" class="blank">{{ t('回收站为空','Trash is empty') }}</p>
          <div class="row between entry" v-for="item in trash" :key="item.id">
            <strong>{{ label(item) }}</strong>
            <small>{{ item.actor }} · {{ new Date(item.created.replace(' ','T')+'Z').toLocaleDateString() }}</small>
            <button class="action" @click="archive(item,true)"><RotateCcw :size="16"/>{{ t('恢复','Restore') }}</button>
          </div>
        </div>
        <template v-else>
          <div class="row between">
            <small>{{ children.length }} {{ t('项','items') }}</small>
            <div class="row">
              <button class="action" @click="create('folder')"><Plus :size="15"/>{{ t('新建目录','New folder') }}</button>
              <button class="action primary" @click="create('article')"><Plus :size="15"/>{{ t('新建文章','New article') }}</button>
            </div>
          </div>
          <div class="entries">
            <div class="entry" v-for="(item,i) in children" :key="item.id">
              <button class="entry-title" @click="choose(deviceId,item.id)">
                <component :is="item.kind==='folder'?Folder:FileText" :size="18"/>
                <span>{{ label(item) }}
                  <small v-if="item.kind==='folder'">{{ nodes.filter(n=>n.parent===item.id).length }} {{ t('项','items') }}</small>
                  <small v-else>{{ item.has_zh ? t('英文 · 中文','EN · ZH') : item.has_en ? t('英文','EN') : t('未发布','Unpublished') }}</small>
                </span>
              </button>
              <button class="icon" :disabled="i===0" :aria-label="t('上移 ','Move up ')+label(item)" :title="t('上移','Move up')" @click="move(i,-1)"><ArrowUp :size="16"/></button>
              <button class="icon" :disabled="i===children.length-1" :aria-label="t('下移 ','Move down ')+label(item)" :title="t('下移','Move down')" @click="move(i,1)"><ArrowDown :size="16"/></button>
              <button class="icon" :aria-label="t('编辑 ','Edit ')+label(item)" :title="t('编辑或移动','Edit or move')" @click="create(item.kind,item)"><Pencil :size="15"/></button>
              <button class="icon danger" :aria-label="t('移入回收站 ','Trash ')+label(item)" :title="t('移入回收站','Move to trash')" @click="archive(item)"><Trash2 :size="15"/></button>
            </div>
            <p class="blank" v-if="!children.length">{{ t('此目录为空，可新建目录或文章。','Create a folder or article to get started.') }}</p>
          </div>
          <small v-if="!device.visible">{{ t('发布至少一篇英文文章后，可在设备根目录公开设备。','Publish one English article, then list this device from its root.') }}</small>
        </template>
      </template>
    </section>
  </div>
</template>
