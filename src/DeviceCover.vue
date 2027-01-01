<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { Upload, RotateCcw } from '@lucide/vue'
import { api, t } from './api'

const props = defineProps(['device', 'run'])
const emit = defineEmits(['saved', 'message'])
const picker = ref(null)
const file = ref(null)
const preview = ref('')
const reset = ref(false)
const custom = computed(() => props.device.cover.startsWith('/api/covers/'))

function cancel() {
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = ''
  file.value = null
  reset.value = false
}
onBeforeUnmount(cancel)

function pick(event) {
  const item = event.target.files[0]
  event.target.value = ''
  if (!item) return
  props.run(async () => {
    if (!item.size || item.size > 8 * 1024 ** 2 || !/\.(png|jpe?g|webp)$/i.test(item.name))
      throw new Error(t('请选择不超过 8 MB 的 PNG、JPG 或 WebP 图片。','Choose a PNG, JPG or WebP up to 8 MB.'))
    const url = URL.createObjectURL(item)
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      if (image.naturalWidth * image.naturalHeight > 40000000) throw new Error()
    } catch {
      URL.revokeObjectURL(url)
      throw new Error(t('请使用有效的图片，最多 4000 万像素。','Use a valid image up to 40 MP.'))
    }
    cancel()
    file.value = item
    preview.value = url
  })
}

function save() {
  props.run(async () => {
    const path = 'devices/' + props.device.id + '/cover'
    const body = new FormData()
    if (file.value) body.append('file',file.value)
    const result = await api(path, reset.value ? {} : body, reset.value ? 'DELETE' : 'PUT')
    emit('saved', result.cover)
    emit('message', reset.value ? t('已恢复默认封面','Default cover restored') : t('首页封面已保存','Home cover saved'))
    cancel()
  })
}
</script>

<template>
  <div class="cover-editor">
    <div class="stage-cover">
      <img :src="preview || device.cover" :alt="t('首页封面预览','Home cover preview')">
    </div>
    <div class="details">
      <strong>{{ t('首页封面','Home cover') }}</strong>
      <p>{{ t('中英文首页共用。建议使用横向透明背景产品图。','Shared by both languages. A landscape product image with a transparent background works best.') }}</p>
      <small>PNG / JPG / WebP · ≤ 8 MB</small>
      <input ref="picker" hidden type="file" accept=".png,.jpg,.jpeg,.webp" @change="pick">
      <div class="row">
        <button class="action" @click="picker.click()"><Upload :size="16"/>{{ t('选择封面','Choose cover') }}</button>
        <button v-if="custom && !reset" class="action" @click="cancel(); reset=true"><RotateCcw :size="16"/>{{ t('恢复默认','Restore default') }}</button>
      </div>
    </div>
    <div v-if="file || reset" class="row pending-cover">
      <small>{{ reset ? t('保存后将移除当前封面并恢复默认图。','Saving will remove this cover and restore the default.') : file.name }}</small>
      <button @click="cancel">{{ t('取消','Cancel') }}</button>
      <button class="primary" @click="save">{{ t('保存封面','Save cover') }}</button>
    </div>
  </div>
</template>

<style scoped>
.cover-editor { display:grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap:24px; align-items:center }
.stage-cover { display:grid; place-items:center; border-radius:18px; background:radial-gradient(ellipse,var(--selected),var(--subtle)); padding:18px; height:210px }
.stage-cover img { width:100%; height:174px; object-fit:contain; min-width:0 }
.details p { line-height:1.65; margin:10px 0 4px }
.details .row { margin-top:12px; gap:14px }
.details button:first-child { color:var(--blue) }
.pending-cover { grid-column:1/-1; padding-top:18px; border-top:1px solid var(--line) }
.pending-cover small { flex:1; overflow-wrap:anywhere }
@media(max-width:650px) {
  .cover-editor { grid-template-columns: minmax(0,1fr); gap:16px }
  .pending-cover small { flex-basis:100% }
}
</style>
