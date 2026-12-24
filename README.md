# 星球探险家 · Planet Explorer 🪐

面向儿童的沉浸式 3D 地球、太阳系与动物科普游戏。通过交互式星图进入地球、地貌和动物栖息地，观察生物、听普通话故事、答题收集星星。无需登录，进度由浏览器本地保存。

**[在线体验 / Live demo](https://planet.social-life.top/)**

## 功能 / Features

- 太阳系三维星图、可暂停或变速的公转演示、行星科普卡片。
- 可旋转缩放的地球、六种典型地貌、102 个观察点及 60 种动物（41 种陆生、19 种水生）。
- 跟随观察与自由漫步/游动、不同栖息地及程序化动物行为。
- 普通话故事、互动问答、收集星星、儿童触控界面。
- 手机竖屏自适应近景取景、桌面及平板布局、独立离线单 HTML 构建。

## 本地运行 / Getting started

需要 Node.js 22+、npm，以及启用硬件加速、支持 WebGL 2 的新版 Chrome / Edge 等浏览器。

```bash
npm ci
npm run build
npm run dev
```

`npm run build` 会生成自包含的 `index.html`，可直接打开或复制到其他电脑离线使用；`npm run dev` 在 `http://127.0.0.1:5173` 提供开发预览。普通话录音已附带，正常构建、运行和测试不需要任何 API 密钥或云账号。

## 测试 / Tests

```bash
npm test
```

测试需要本机安装 Google Chrome。默认测试检查桌面和手机模拟尺寸的星图、地球、动物、录音嵌入及答题计分；`tests/` 中另有原工程的专项检查脚本（部分适用于特定历史场景，仅供进一步调试）。输出存放于被 Git 忽略的 `test-output/`。实拍对照图鉴、对比照片、未公开的图鉴生成脚本和历史缓存不在本次开源范围。

## 项目结构 / Structure

- `src/solar.js`、`src/globe.js`、`src/terrain.js`：太阳系、地球和地形。
- `src/animals.js`、`src/wildlife.js` 及各物种模块：动物 3D 模型。
- `src/dive.js`、`src/land.js`、`src/biome.js`：栖息地及交互。
- `src/data.js`：科普知识、地点和问答。
- `assets/`：构建所需图像与普通话录音。
- `build.mjs`：由 esbuild 打包资源，生成离线 HTML。

## 教学说明 / Educational notes

行星相对距离、大小、自转、公转速度，动物形态、分布和运动均为教学示意，不代表科学测量、实时位置或完整野外观测。高程采用 NASA Blue Marble 数据，受分辨率与上限限制。部分动物模型共享骨架和步态。

## 许可与致谢 / License & credits

项目原创代码采用 [MIT License](LICENSE)。第三方软件、数据、素材及其衍生部分不因本仓库公开而改为 MIT；请参阅 [ASSET_CREDITS.md](ASSET_CREDITS.md)。

- [Three.js](https://threejs.org/)、[Lucide](https://lucide.dev/)、[world-atlas](https://github.com/topojson/world-atlas) 与 [Natural Earth](https://www.naturalearthdata.com/)。
- [NASA Solar System](https://science.nasa.gov/solar-system/) 与 [Blue Marble](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/topography-bathymetry-maps/)。
- 动物形态及生态知识参考 NOAA、圣迭戈动物园、iNaturalist 等公开资料。
- 海洋跟随体验参考 OpenAI 展示项目 [Abyss](https://learn.chatgpt.com/showcase/abyss)。

本仓库由已上线的沉浸近景音效版整理，保留原始工程，未包含账号密钥、部署配置、原始生成服务脚本、测试缓存、个人路径或历史提交记录。
