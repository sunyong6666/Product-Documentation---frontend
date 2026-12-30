<script setup>
import { onMounted, ref, nextTick } from 'vue'
import { ArrowLeft, LockKeyhole, LogOut, CircleAlert } from '@lucide/vue'
import { api, t } from './api'
import Workspace from './Workspace.vue'
import Accounts from './Accounts.vue'
import './management.css'

const emit = defineEmits(['message'])
const user = ref(null)
const name = ref('')
const password = ref('')
const section = ref('docs')
const error = ref('')
const errorDialog = ref(null)
const busy = ref(false)
const ready = ref(false)
function setUser(value) {
  user.value = value
  section.value = 'docs'
  password.value = ''
  history.replaceState(null, '', value ? '#/admin' : '#/login')
}
async function run(task) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const result = await task()
    if (result?.account) setUser(result.account)
  }
  catch (e) {
    if (e.status === 401 && user.value && !(await api('session').catch(() => null))) setUser(null)
    const detail = e.message || t('请稍后重试','Please try again')
    const parts = detail.split(' / ')
    error.value = parts.length === 2 ? t(...parts) : detail
  } finally {
    busy.value = false
    ready.value = true
    if (error.value) {
      await nextTick()
      errorDialog.value?.showModal()
    }
  }
}
function signIn() {
  run(async () => {
    const account = await api('login', { name:name.value.trim(), password:password.value })
    return { account }
  })
}
function signOut() {
  run(async () => { await api('logout', {}); setUser(null) })
}
onMounted(() => run(async () => setUser(await api('session'))))
</script>

<template>
  <main class="manage container" v-if="ready">
    <form class="panel login stack" v-if="!user" @submit.prevent="signIn">
      <div class="lock"><LockKeyhole :size="25" /></div>
      <h1>{{ t('管理登录','Sign in') }}</h1>
      <p>{{ t('请使用管理员分配的账号。','Use the account assigned by your administrator.') }}</p>
      <label>{{ t('账号','Username') }}<input v-model="name" autocomplete="username" required maxlength="48" autofocus></label>
      <label>{{ t('密码','Password') }}<input v-model="password" type="password" autocomplete="current-password" required maxlength="128"></label>
      <button class="primary" :disabled="busy">{{ t('登录','Sign in') }}</button>
      <a href="#/" class="action"><ArrowLeft :size="16"/>{{ t('返回设备目录','Back to devices') }}</a>
    </form>
    <template v-else>
      <div class="row heading">
        <h1>{{ t('文档管理','Documentation') }}</h1>
        <div class="row"><span>{{ user.name }}</span>
          <button class="action" @click="signOut"><LogOut :size="16"/>{{ t('退出登录','Sign out') }}</button>
        </div>
      </div>
      <nav class="row tabs">
        <button v-for="(title,id) in {docs:t('设备与文档','Devices'), ...(user.admin ? {users:t('账号分配','Accounts')} : {}), password:t('修改密码','Password')}"
          :key="id" :aria-pressed="section===id" :disabled="busy" @click="section=id">{{ title }}</button>
      </nav>
      <fieldset :disabled="busy">
        <Workspace v-if="section==='docs'" :run="run" @message="emit('message',$event)" />
        <Accounts v-else :key="section" :section="section" :run="run" @message="emit('message',$event)" @changed="setUser(null)" />
      </fieldset>
    </template>
    <dialog class="error-dialog" ref="errorDialog" role="alertdialog" aria-labelledby="error-title"
      aria-describedby="error-detail" @close="error=''" @click.self="errorDialog.close()">
      <form method="dialog">
        <h2 id="error-title"><CircleAlert :size="22"/>{{ t('操作失败','Action failed') }}</h2>
        <p id="error-detail">{{ error }}</p>
        <button class="primary" autofocus>{{ t('知道了','OK') }}</button>
      </form>
    </dialog>
  </main>
</template>
