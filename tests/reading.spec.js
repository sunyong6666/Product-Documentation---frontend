import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const [manual] = JSON.parse(readFileSync('src/generated/catalog.json', 'utf8'))
const book = '#/docs/ai-vision/'
const errors = []
const button = (page, name) => page.getByRole('button', { name, exact: true })
test.beforeEach(async ({page}) => {
  errors.length = 0
  page.on('pageerror', err => errors.push(err.message))
  page.on('response', res => { if (res.status() >= 400) errors.push(res.url()) })
  page.on('request', req => { if (!/^(http:\/\/127\.0\.0\.1:4189\/|file:|data:)/.test(req.url())) errors.push(req.url()) })
})
test.afterEach(() => expect(errors).toEqual([]))

test('语言菜单的对勾不改变中英文文字的中心位置', async ({page}) => {
  await page.goto('/')
  for (const width of [1280,375]) {
    await page.setViewportSize({width,height:800})
    for (const name of ['English','简体中文']) {
      await page.getByRole('combobox',{name:'语言 / Language'}).click()
      const menu = page.getByRole('listbox')
      await expect(menu).toBeVisible()
      const bounds = await menu.boundingBox()
      for (const label of await menu.locator('b').all()) {
        const rect = await label.boundingBox()
        expect(rect.x + rect.width / 2).toBeCloseTo(bounds.x + bounds.width / 2, 1)
      }
      await expect(menu.locator('[aria-selected=true] .check')).toBeVisible()
      await menu.getByRole('option',{name}).click()
    }
  }
})

test('设备目录、章节树、页内目录、前后翻页与刷新', async ({page}) => {
  const requests = []
  page.on('request', r => requests.push(r.url()))
  await page.goto('/')
  await expect(page.locator('.device')).toHaveCount(1)
  await expect(page.locator('main a')).toHaveCount(1)
  await expect(page.locator('main button')).toHaveCount(0)
  await expect(page.getByText('我的收藏')).toHaveCount(0)
  await expect(page.locator('.device')).toHaveText('AI-Vision')
  expect(requests.some(url => /catalog|offline.js/.test(url))).toBe(false)
  await page.locator('.device').click()
  await expect(page.locator('.topbar .actions > *')).toHaveCount(2)
  await expect(page.locator('a[href="#/login"]')).toHaveCount(0)
  const language = page.getByRole('combobox',{name:'语言 / Language'})
  const width = (await language.boundingBox()).width
  await language.click()
  await page.getByRole('option',{name:'English'}).click()
  await expect(language).toHaveText('EN')
  expect((await language.boundingBox()).width).toBe(width)
  await language.click()
  await page.getByRole('option',{name:'简体中文'}).click()
  await button(page,'设备接入').click()
  for (const id of ['ev3','spike','arduino','microbit','icbricks']) {
    await page.locator('.sidebar a[href="'+book+id+'"]').click()
    await expect(page.locator('h1')).toHaveText(manual.pages.find(p => p.id === id).title)
    await expect(page.locator('.sidebar [aria-current]')).toHaveAttribute('href',book + id)
  }
  await page.locator('.brand').click()
  await page.locator('.device').first().click()
  await expect(button(page, '收藏文章')).toHaveCount(0)
  await expect(page.locator('h1')).toHaveText('Introduction')
  await page.locator('.outline a').filter({hasText:'Specifications'}).click()
  await expect(page.locator('#specifications')).toBeInViewport()
  await page.reload()
  await expect(page.locator('#specifications')).toBeInViewport()
  await page.locator('.forward').click()
  await expect(page.locator('h1')).toHaveText('Quick Start')
  await expect(page.locator('.missing')).toHaveText(/Q3.gif/)
  await page.locator('.turn-pages a').first().click()
  await expect(page.locator('h1')).toHaveText('Introduction')
  await button(page,'AI 功能').click()
  await page.getByRole('link',{name:'颜色识别',exact:true}).click()
  await expect(page.locator('h1')).toHaveText('Color Recognition')
  await page.locator('article img').click()
  await expect(page.locator('.lightbox')).toBeVisible()
  const size = await page.locator('.lightbox img').boundingBox()
  expect(size.width).toBeGreaterThan(280)
  await button(page, '放大图片').click()
  expect((await page.locator('.lightbox img').boundingBox()).width).toBeGreaterThan(size.width)
  await page.keyboard.press('Escape')
  await expect(page.locator('.lightbox')).toBeHidden()
  await page.locator('.brand').click()
  await expect(page.locator('.devices')).toBeVisible()
})

test('搜索中文、英文和代码，直达函数小节和复制', async ({page,context}) => {
  await context.grantPermissions(['clipboard-read','clipboard-write'])
  await page.goto('/')
  await page.keyboard.press('Control+k')
  const search = page.getByRole('searchbox')
  await search.fill('颜色识别')
  await expect(page.locator('.selected')).toContainText('颜色识别')
  await search.fill('boot verification')
  await expect(page.locator('.selected')).toContainText('I²C')
  await search.fill('get_wifi_server_ip')
  await search.press('Enter')
  await expect(page.locator('h1')).toHaveText('Extension - Arduino')
  await expect(page.locator('#get_wifi_server_ip')).toBeInViewport()
  await expect(page.locator('.outline [aria-current]')).toBeInViewport()
  await page.goto('/' + book + 'arduino/get_color_rgb')
  await expect(page.locator('#get_color_rgb')).toBeInViewport()
  const copy = page.locator('#get_color_rgb ~ .code-block button').first()
  await copy.click()
  await expect(copy).toHaveText('已复制')
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('#include')
  await button(page,'复制链接').click()
  await expect(page.getByRole('status')).toBeVisible()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(book + 'arduino')
})

test('主题持久化与搜索框内的最近阅读', async ({page}) => {
  await page.goto('/')
  await page.locator('.device').click()
  await button(page,'设备接入').click()
  await page.getByRole('link', {name:'LEGO SPIKE'}).click()
  await button(page, '切换深色模式').click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.locator('.brand').click()
  await page.keyboard.press('Control+k')
  await expect(page.locator('.result a').first()).toContainText('LEGO SPIKE')
  await page.locator('.result a').first().click()
  await expect(page.locator('h1')).toContainText('SPIKE')
  await button(page,'搜索文档').click()
  await button(page,'清空记录').click()
  await expect(page.locator('.results small')).toContainText('常用文档')
})

test('手机抽屉、章节定位和无效链接恢复', async ({page}) => {
  await page.setViewportSize({width:375,height:740})
  await page.goto('/' + book + 'no-such-page')
  await page.locator('.not-found a').click()
  await page.locator('.device').first().click()
  await button(page,'文档目录').click()
  await button(page,'搜索文档').click()
  await expect(page.getByRole('searchbox')).toBeVisible()
  await page.keyboard.press('Escape')
  await button(page,'文档目录').click()
  await page.locator('.drawer a').filter({hasText:'快速开始'}).click()
  await button(page,'本页内容').click()
  await page.locator('.drawer a').filter({hasText:'Basic Operation'}).click()
  await expect(page.locator('#basic-operation')).toBeInViewport()
  await button(page,'文档目录').click()
  await page.locator('.drawer button').filter({hasText:'通信协议'}).click()
  await page.locator('.drawer a').filter({hasText:'UART'}).click()
  await expect(page.locator('h1')).toHaveText('UART')
  await expect(page.locator('.drawer')).toBeHidden()
  await expect(page.locator('h1')).toBeInViewport()
})

test('全量文章、图片和窄屏布局', async ({page}) => {
  await page.setViewportSize({width:360,height:780})
  for (const item of manual.pages) {
    await page.goto('/' + item.path)
    await expect(page.locator('h1')).toHaveText(item.title)
    const missing = await page.locator('article img').evaluateAll(async images => {
      await Promise.all(images.map(image => {
        image.loading = 'eager'
        if (!image.complete) return new Promise(resolve => { image.onload = image.onerror = resolve })
      }))
      return images.filter(image => !image.naturalWidth).map(image => image.src)
    })
    expect(missing).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth), item.id).toBeLessThanOrEqual(360)
  }
})

test('直接打开离线构建，导航及文章图片可用', async ({page}) => {
  await page.goto(pathToFileURL('dist/index.html').href)
  await expect(page.locator('.devices')).toBeVisible()
  await expect.poll(() => page.locator('.device img').first().evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
  await page.locator('.device').first().click()
  await expect(page.locator('h1')).toHaveText('Introduction')
  await expect.poll(() => page.locator('article img').first().evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
})
