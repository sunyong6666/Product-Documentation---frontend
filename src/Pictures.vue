<script setup>
import { ref, computed, onMounted } from 'vue'
import { Upload, Trash2, Copy, X, Image as Picture } from '@lucide/vue'
import { api, t } from './api'
const props = defineProps(['device','parent','run'])
const emit = defineEmits(['message'])
const items = ref([])
const ready = ref(false)
const query = ref('')
const picker = ref(null)
const dialog = ref(null)
const preview = ref(null)
const base = 'devices/'+props.device+'/images'
const suffix = props.parent ? '?parent='+props.parent : ''
const filtered = computed(() => items.value.filter(item=>item.name.toLowerCase().includes(query.value.trim().toLowerCase())))
const reference = item => '![](' + 'img/' + encodeURIComponent(item.name).replaceAll('(', '%28').replaceAll(')', '%29') + ')'
async function load() {
  items.value = await api(base+suffix)
  ready.value = true
}
function upload() {
  const files = [...picker.value.files]
  picker.value.value = ''
  if (!files.length) return
  props.run(async () => {
    if (files.length>100 || files.reduce((n,f)=>n+f.size,0)>64*1024*1024)
      throw Error(t('每批最多 100 张、合计 64 MB','Up to 100 images, 64 MB total'))
    const data = new FormData()
    for (const file of files) data.append('files',file)
    const {added} = await api(base+suffix,data)
    query.value = ''
    await load()
    emit('message',added ? t('已上传 '+added+' 张图片',added+' images uploaded') : t('相同图片已存在','Images already exist'))
  })
}
function remove(item) {
  const note = item.uses ? t('已有文章版本会保留原图。','Existing versions will keep their image.') : t('删除后无法恢复。','This cannot be undone.')
  if (!confirm(t('从当前目录删除 ','Delete from this folder: ')+item.name+'?\n'+note)) return
  props.run(async () => {
    await api(base+'/'+item.id+suffix,{},'DELETE')
    await load()
    emit('message',t('图片已从当前目录删除','Image removed'))
  })
}
async function copy(item) {
  try {
    await navigator.clipboard.writeText(reference(item))
    emit('message',t('已复制 Markdown 引用','Markdown copied'))
  } catch {
    prompt(t('复制图片引用','Copy image reference'),reference(item))
  }
}
function open(item) {
  preview.value = item
  dialog.value.showModal()
}
onMounted(()=>props.run(load))
</script>

<template>
  <div class="stack pictures">
    <div class="row between">
      <h3>img <small>({{ items.length }})</small></h3>
      <input ref="picker" type="file" accept=".jpg,.jpeg,.png,.gif,.webp,.bmp" hidden multiple @change="upload">
      <button class="action primary" @click="picker.click()"><Upload :size="16"/>{{ t('上传图片','Upload images') }}</button>
    </div>
    <p>{{ t('当前目录内的中英文文章共用图片。复制引用后粘贴到 Markdown，例如','Both languages in this folder share images. Paste the reference into Markdown, e.g.') }} <code>![](img/front.png)</code></p>
    <input v-if="items.length" type="search" :placeholder="t('按文件名搜索图片','Search images by name')" v-model="query">
    <div v-if="!filtered.length && ready" class="blank">
      <Picture :size="30"/>
      {{ query ? t('没有匹配的图片','No matching images') : t('当前目录还没有图片','No images in this folder') }}
    </div>
    <div class="gallery">
      <div class="tile" v-for="item in filtered" :key="item.id">
        <button class="thumbnail" :title="item.name" @click="open(item)"><img :src="'/api/thumbnails/'+item.id"  loading="lazy" :alt="item.name"></button>
        <div class="caption">
          <strong :title="item.name">{{ item.name }}</strong>
          <small>{{ item.width }} × {{ item.height }} · {{ item.size >= 1048576 ? (item.size/1048576).toFixed(1)+' MB' : Math.ceil(item.size/1024)+' KB' }}</small>
          <small>{{ t('引用文章数','Articles') }} · {{ item.uses }}</small>
          <div class="row between">
            <button class="action" @click="copy(item)"><Copy :size="14"/>{{ t('复制引用','Copy link') }}</button>
            <button class="icon danger" :aria-label="t('删除 ','Delete ')+item.name" :title="t('删除图片','Delete image')" @click="remove(item)"><Trash2 :size="16"/></button>
          </div>
        </div>
      </div>
    </div>
    <dialog ref="dialog" @click.self="dialog.close()" @close="preview=null">
      <template v-if="preview">
        <div class="row between"><strong>{{ preview.name }}</strong><button class="icon" :aria-label="t('关闭','Close')" @click="dialog.close()"><X :size="20"/></button></div>
        <img :src="preview.url" :alt="preview.name">
        <code>{{ reference(preview) }}</code>
      </template>
    </dialog>
    <small>PNG · JPEG · GIF · WebP · BMP　{{ t('每批最多 100 张，共 64 MB','Up to 100 files, 64 MB total') }}</small>
  </div>
</template>

<style scoped>
.gallery { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(168px,100%),1fr)); gap:14px }
.tile { border-radius:14px; overflow:hidden; border:1px solid var(--line); min-width:0 }
.thumbnail { background:#f4f6fa; width:100%; display:grid; place-items:center; height:134px; cursor:zoom-in }
.thumbnail img { width:100%; height:134px; object-fit:contain; padding:10px }
.caption { display:grid; padding:12px 12px 5px; gap:2px; grid-template-columns:minmax(0,1fr) }
.caption strong { overflow:hidden; text-overflow:ellipsis; white-space:nowrap }
.caption .action { color:var(--blue); font-size:13px }
.caption .row { gap:2px }
.caption small { font-size:12px }
dialog { padding:18px; max-width:90vw }
dialog img { display:block; margin:14px auto; max-width:80vw; max-height:65vh; object-fit:contain }
.pictures { gap:14px }
@media(max-width:500px){ .gallery { grid-template-columns:repeat(2,minmax(0,1fr));gap:8px } .caption {padding-inline:7px} .caption .action {gap:3px;font-size:12px} }
</style>
