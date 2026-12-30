<script setup>
import { computed, ref, onMounted, nextTick } from 'vue'
import { Upload, ArrowUpRight } from '@lucide/vue'
import { api, t, localizeHtml } from './api'
const props = defineProps(['node','device','run','refresh'])
const emit = defineEmits(['message'])
const language = ref('en')
const versions = ref([])
const current = ref(null)
const body = ref(null)
const file = ref(null)
const list = computed(() => versions.value.filter(v => v.lang===language.value))
const path = 'articles/' + props.node.id
async function show(version) {
  current.value = null
  body.value = version ? await api('revisions/'+version.id) : null
  current.value = version
}
async function load(id) {
  versions.value = await api(path)
  await show(list.value.find(v=>v.id===id) || list.value[0])
}
function chooseVersion(event) {
  const version = list.value.find(item => item.id === event.target.value)
  props.run(() => show(version))
}
function switchLanguage(value) {
  props.run(async () => {
    language.value = value
    file.value.value = ''
    await show(list.value[0])
  })
}
function upload() {
  props.run(async () => {
    const doc = file.value.files[0]
    if (!doc?.name.toLowerCase().endsWith('.md') || !doc.size || doc.size > 1024 ** 2)
      throw new Error(t('请选择非空的 .md 文件（≤ 1 MB）','Choose a non-empty .md file (≤ 1 MB).'))
    const data = new FormData()
    data.append('file',doc)
    const result = await api(path+'?lang='+language.value, data)
    await load(result.id)
    file.value.value = ''
    emit('message',t('已保存，请预览并发布','Saved. Review before publishing.'))
  })
}
function publish() {
  props.run(async () => {
    const id = current.value.id
    await api('revisions/'+id+'/publish', {})
    await props.refresh()
    await load(id)
    emit('message',t('此语言版本已发布','Version published'))
  })
}
onMounted(() => nextTick(() => props.run(load)))
</script>

<template>
  <div class="row languages">
    <button v-for="(name,key) in {en:t('英文','English'),zh:t('中文','Chinese')}" :key="key" :aria-pressed="language===key" @click="switchLanguage(key)">
      {{ name }} · {{ node['has_'+key] ? t('已发布','Published') : t('未发布','Unpublished') }}
    </button>
  </div>
  <form class="stack upload" @submit.prevent="upload">
    <label>{{ language==='en' ? t('上传英文文档','Upload English document') : t('上传中文文档','Upload Chinese document') }}
      <input ref="file" type="file" accept=".md" required>
    </label>
    <p>{{ t('配图请在上级目录的「图片 img」中上传，中英文共用 ![](img/front.png)。首行使用 # 标题。上传 UTF-8 Markdown（≤ 1 MB）','Use ![](img/front.png) for shared images uploaded in the parent folder. Start with # Title. Choose UTF-8 Markdown (≤ 1 MB).') }}</p>
    <button class="secondary action"><Upload :size="16"/>{{ t('上传并预览','Upload & preview') }}</button>
  </form>
  <p v-if="language==='zh' && !node.has_en">{{ t('可以先上传中文，发布前需先发布英文版。','Chinese drafts are allowed. Publish English first.') }}</p>
  <p v-if="!device.visible">{{ t('设备尚未公开。发布后，点击目录顶部的设备名称即可公开设备。','After publishing, select the device name in the tree to list it publicly.') }}</p>
  <template v-if="list.length && current && body">
    <label>{{ t('版本记录','Version history') }}
      <select :value="current.id" @change="chooseVersion">
        <option v-for="v in list" :value="v.id" :key="v.id">{{ v.live ? t('已发布','Live') : t('未发布','Inactive') }} · {{ new Date(v.created.replace(' ','T')+'Z').toLocaleString() }} · {{ v.author }} · {{ v.filename }}</option>
      </select>
    </label>
    <div class="row between">
      <h3>{{ t('内容预览','Preview') }}</h3>
      <button v-if="!current.live" class="primary" :disabled="language==='zh' && !node.has_en" @click="publish">{{ language==='en' ? t('发布英文版','Publish English') : t('发布中文版','Publish Chinese') }}</button>
      <a v-else-if="device.visible" class="action" :href="'#/docs/'+device.id+'/'+node.id">{{ t('打开阅读页','Read article') }}<ArrowUpRight :size="17"/></a>
    </div>
    <div class="preview" :lang="language"><h2>{{ body.title }}</h2><article class="prose" v-html="localizeHtml(body.html)"></article></div>
  </template>
</template>
