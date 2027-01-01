<script setup>
import { ArrowRight, BookOpen } from '@lucide/vue'
import { directory, pending } from './library'
import { t } from './api'
</script>

<template>
  <main class="container directory">
    <h1>{{ t('设备目录', 'Devices') }}</h1>
    <nav class="devices" :class="{ single: directory.length === 1 }" :aria-label="t('设备目录', 'Devices')">
      <a v-for="device in directory" :key="device.id" class="device" :href="device.path"
         :aria-label="device.name">
        <div class="art" aria-hidden="true">
          <div class="rings"></div>
          <img :src="device.cover" alt="" :class="{ custom: device.cover.startsWith('/api/covers/'), placeholder: device.cover === 'images/mark.svg' }">
        </div>
        <div class="copy">
          <span class="label"><BookOpen :size="18" />{{ t('用户手册', 'User guide') }}</span>
          <h2>{{ device.name }}</h2>
          <p v-if="directory.length === 1 && device.id === 'ai-vision'">
            {{ t('连接设备，配置通信协议，学习如何识别颜色、人脸和物体。', 'Connect your device, configure communication protocols, and recognize colors, faces, and objects.') }}
          </p>
          <span class="read">{{ t('开始阅读', 'Start reading') }}<ArrowRight :size="18" /></span>
        </div>
      </a>
    </nav>
    <p v-if="!pending && !directory.length">{{ t('暂无公开设备', 'No devices published yet') }}</p>
  </main>
</template>

<style scoped>
.directory { padding-block: clamp(40px, 8vh, 88px) 64px }
h1 { margin-bottom: 30px; font-size: clamp(28px, 3vw, 38px); line-height: 1.25; letter-spacing: -.04em }
.devices { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 24px }
.device {
  --sky: #d6eaff;
  --glow: #a2cfff;
  --ring: #fff9;
  display: flex; flex-direction: column; isolation: isolate; position: relative; overflow: hidden;
  border-radius: 26px; border: 1px solid var(--line); background: var(--panel);
  box-shadow: 0 8px 28px #172e5507, 0 2px 5px #172e5504;
  transition: border-color .3s, box-shadow .3s;
}
[data-theme=dark] .device { --sky: #173256; --glow: #295b97; --ring: #addaff26 }
.art {
  position: relative; display: grid; place-items: center; overflow: hidden;
  height: 236px; mask-image: linear-gradient(black 84%, transparent); background: radial-gradient(ellipse at 50% 55%, var(--glow), var(--sky) 45%, transparent 80%);
}
.rings, .rings::before, .rings::after {
  position: absolute; inset: 0; margin: auto; border: 1px solid var(--ring); border-radius: 50%;
}
.rings { width: 72%; aspect-ratio: 1; height: auto; top: 50%; bottom: auto; transform: translateY(-50%) }
.rings::before, .rings::after { content: ''; inset: -17%; opacity: .75 }
.rings::after { inset: -34%; opacity: .5 }
.art img { position: relative; width: 84%; max-width: 360px; max-height: 220px; transition: transform .5s cubic-bezier(.2,.7,.2,1) }
.art img.placeholder { width: 28% }
.copy { padding: 24px 30px 32px; display: flex; flex-direction: column; align-items: flex-start; flex: 1; min-width: 0 }
.label, .read { display: inline-flex; align-items: center; gap: 9px; font-weight: 550 }
.label { font-size: 14px; color: var(--muted) }
h2 { font-size: 27px; line-height: 1.2; letter-spacing: -.035em; margin: 12px 0 24px; max-width: 100%; overflow-wrap: anywhere }
.read { margin-top: auto; color: var(--blue); font-size: 15px }
.read svg { transition: transform .25s }
.single .device { flex-direction: row-reverse; align-items: center; min-height: clamp(380px, 36vw, 470px); border-radius: 32px }
.single .art {
  position: absolute; inset: 0 0 0 auto; width: 68%; height: 100%; padding-left: 13%; z-index: -1; mask-image: linear-gradient(90deg, transparent 10%, black 26%);
  background: radial-gradient(ellipse 70% 91% at 62% 52%, var(--glow), var(--sky) 50%, transparent 90%);
}
.single .rings { width: 56%; left: 19% }
.single .art img { max-width: 570px; max-height: none; width: 94% }
.single .art img.placeholder { width: 36% }
.single .copy { padding: 54px 55% 54px 7% }
.single .label { color: var(--blue); font-size: 15px }
.single h2 { font-size: clamp(36px, 4.4vw, 60px); margin: 20px 0 0 }
.single p { font-size: clamp(15px, 1.35vw, 18px); color: var(--muted); margin: 18px 0 0; line-height: 1.8; max-width: 23em; text-wrap: balance }
.single .read { height: 46px; padding: 0 23px; border-radius: 30px; color: white; background: #0769dc; margin-top: 34px; gap: 14px; transition: background .25s }
@media (hover:hover) {
  .device:hover { border-color: var(--edge); box-shadow: 0 14px 40px #122c5910 }
  .device:hover img { transform: translateY(-4px) scale(1.035) }
  .device:hover .read svg { transform: translateX(4px) }
  .single .device:hover .read { background: #005cc7 }
}
@media (max-width: 760px) {
  .directory { padding-block: 32px 40px }
  h1 { margin-bottom: 22px }
  .devices { gap: 18px }
  .single .device { flex-direction: column; border-radius: 24px }
  .single .art { position: relative; width: 100%; height: clamp(210px, 58vw, 308px); padding: 0; mask-image: linear-gradient(black 84%, transparent);
    background: radial-gradient(ellipse at 52% 36%, var(--glow), var(--sky) 45%, transparent 76%) }
  .single .rings { left: 0; width: 70% }
  .single .art img { max-width: 440px; width: 90%; max-height: 96%; object-fit: contain }
  .single .copy { width: 100%; padding: 14px 8% 36px; align-items: center; text-align: center }
  .single .label { font-size: 14px }
  .single h2 { margin-top: 12px; font-size: 34px }
  .single p { margin-top: 14px; text-wrap: balance }
  .single .read { margin-top: 24px; height: 44px }
}
/* 为任意宽高比预留安全边距，避免竖图裁切或变形。 */
.art img.custom { object-fit: contain; height: 192px; width: 78%; border-radius: 12px }
.single .art img.custom { height: clamp(260px, 26vw, 330px); width: 82% }
@media (max-width: 760px) {
  .single .art img.custom { height: clamp(160px, 45vw, 230px); width: 80% }
}
</style>
