<script setup>
import { ChevronRight } from '@lucide/vue'
import { directory, pending } from './library'
import { t } from './api'
</script>

<template>
  <main class="container directory">
    <h1>{{ t('设备目录','Devices') }}</h1>
    <nav class="devices" :aria-label="t('设备目录','Devices')" >
      <a v-for="device in directory" :key="device.path" class="device" :href="device.path">
        <img :src="device.cover" alt="" :class="device.id">
        <span>{{ device.name }}<ChevronRight :size="17" /></span>
      </a>
    </nav>
    <p v-if="!pending && !directory.length">{{ t('暂无公开设备','No devices published yet') }}</p>
  </main>
</template>

<style scoped>
.directory { padding-block: clamp(38px, 6vh, 72px) 64px }
h1 { margin-bottom: 30px; font-size: 32px; letter-spacing: -.04em; line-height: 1.3 }
.devices { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 22px }
.device {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  padding: 34px 14px 26px; gap: 26px; background: var(--panel);
  border: 1px solid var(--line); border-radius: 21px; box-shadow: 0 3px 8px #10224304;
  transition: box-shadow .23s, border-color .23s, transform .23s, color .23s;
}
.device img { width: 85%; height: clamp(110px, 11vw, 155px); object-fit: contain; filter: drop-shadow(0 7px 6px #0e254323) }
.device .ai-vision { transform: scale(1.26); filter: none }
.device span { display: flex; align-items: center; gap: 8px; font-size: 19px; font-weight: 600; letter-spacing: -.02em }
.device svg { color: var(--dim); transition: transform .23s }
@media (hover:hover) {
  .device:hover { transform: translateY(-3px); border-color: var(--edge); box-shadow: 0 10px 28px #1029540e; color: var(--blue) }
  .device:hover svg { color: inherit; transform: translateX(3px) }
}
@media (max-width: 960px) {
  .devices { gap: 16px }
  .device { padding: 28px 8px 22px; gap: 22px }
  .device span { font-size: 16px; gap: 4px }
}
@media (max-width: 760px) {
  .directory { padding-block: 28px 40px }
  h1 { margin-bottom: 20px; font-size: 26px }
  .devices { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 13px }
  .device { padding: 24px 4px 18px; gap: 20px; border-radius: 16px }
  .device img { height: clamp(76px, 23vw, 128px) }
  .device span { font-size: clamp(13px,3.65vw,16px); text-align: center }
  .device svg { display: none }
}
.device { overflow-wrap: anywhere }
@media(max-width:760px) { .device:only-child { grid-column: 1/-1; padding: 36px 8px 24px; gap: 32px } .device:only-child img { height: 140px } .device:only-child span { font-size: 18px } }
</style>
