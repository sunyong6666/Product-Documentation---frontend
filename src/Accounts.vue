<script setup>
import { onMounted, ref } from 'vue'
import { api, t } from './api'
const props = defineProps(['section','run'])
const emit = defineEmits(['message','changed'])
const users = ref([])
const name = ref('')
const password = ref('')
const old = ref('')
const selected = ref(null)
async function refresh() { users.value = await api('users') }
function reset(user = null) {
  selected.value = user
  name.value = user?.name || ''
  password.value = ''
}
function save() {
  props.run(async () => {
    if (props.section === 'password') {
      await api('password', {old:old.value,password:password.value})
      emit('changed')
      emit('message', t('密码已修改，请重新登录','Password changed. Sign in again.'))
      return
    }
    if (selected.value) {
      await api('users/' + selected.value.name, {active:!!selected.value.active,password:password.value}, 'PUT')
    } else await api('users', { name:name.value, password:password.value })
    reset()
    await refresh()
    emit('message', t('账号已保存','Account saved'))
  })
}
function toggle(user) {
  props.run(async () => {
    await api('users/' + user.name, {active:!user.active}, 'PUT')
    reset()
    await refresh()
  })
}
onMounted(() => { if (props.section === 'users') props.run(refresh) })
</script>

<template>
  <div class="columns">
    <form class="panel stack" @submit.prevent="save">
      <template v-if="section==='password'">
        <h2>{{ t('修改密码','Change password') }}</h2>
        <label>{{ t('当前密码','Current password') }}<input required v-model="old" type="password" autocomplete="current-password"></label>
      </template>
      <template v-else>
        <h2>{{ selected ? t('重置密码','Reset password') : t('分配编辑账号','Create editor') }}</h2>
        <p>{{ t('编辑可以管理所有设备和文档。','Editors can manage all devices and documents.') }}</p>
        <label>{{ t('账号','Username') }}<input required v-model.trim="name" :disabled="!!selected" pattern="[A-Za-z0-9_.\-]{2,48}" autocomplete="off" :placeholder="t('字母、数字、点、下划线或短横线','Letters, digits, dot, _ or -')"></label>
      </template>
      <label>{{ t('新密码','New password') }}<input v-model="password" required type="password" minlength="8" maxlength="128" autocomplete="new-password" :placeholder="t('至少 8 位','At least 8 characters')"></label>
      <div class="row"><button class="primary">{{ section==='users' && !selected ? t('创建账号','Create account') : t('保存密码','Save password') }}</button>
        <button v-if="selected" type="button" @click="reset()">{{ t('取消','Cancel') }}</button>
      </div>
    </form>
    <section v-if="section==='users'" class="panel stack">
      <h2>{{ t('账号列表','Accounts') }}</h2>
      <div v-for="u in users" :key="u.name" class="row between rule">
        <strong>{{ u.name }}</strong>
        <span v-if="u.name==='admin'">{{ t('唯一管理员','Administrator') }}</span>
        <div v-else class="row">
          <span>{{ u.active ? t('编辑','Editor') : t('已停用','Disabled') }}</span>
          <button @click="reset(u)">{{ t('重置密码','Reset password') }}</button>
          <button @click="toggle(u)">{{ u.active ? t('停用','Disable') : t('启用','Enable') }}</button>
        </div>
      </div>
    </section>
  </div>
</template>
