# 星球探险家 · Planet Explorer 🪐

面向儿童的沉浸式 3D 地球、太阳系与动物科普游戏。通过交互式星图进入地球、地貌和动物栖息地，观察生物、听普通话故事、答题收集星星。无需登录，进度由浏览器本地保存。

**[在线体验 / Live demo](https://planet.social-life.top/)**

## 游戏截图 / Screenshots

以下为最终版游戏在浏览器中的实际渲染画面；手机截图使用移动端尺寸模拟。点击图片可查看原图。

![太阳系 3D 星图](docs/screenshots/01-solar-system.jpg)

| 🌌 公转演示 / Solar orbits | 🌍 地球乐园 / Earth explorer |
| :---: | :---: |
| ![太阳系公转演示](docs/screenshots/02-orbit-demo.jpg) | ![地球地图和动物观察点](docs/screenshots/03-earth-explorer.jpg) |

### 陆地探索 / Land habitats

| 大熊猫 · 竹林 | 长颈鹿 · 草原 |
| :---: | :---: |
| ![竹林中进食的大熊猫](docs/screenshots/04-panda.jpg) | ![草原上的长颈鹿](docs/screenshots/05-giraffe.jpg) |

### 海洋探索 / Ocean habitats

| 小丑鱼 · 珊瑚礁 | 中华白海豚 · 水下 | 蝠鲼 · 水下 |
| :---: | :---: | :---: |
| ![珊瑚礁中的小丑鱼](docs/screenshots/06-clownfish.jpg) | ![水下的中华白海豚](docs/screenshots/07-dolphin.jpg) | ![海床上游动的蝠鲼](docs/screenshots/08-manta-ray.jpg) |

### 手机体验 / Mobile exploration

<p align="center">
  <img src="docs/screenshots/09-mobile-solar.jpg" alt="手机太阳系星图" width="30%" />
  <img src="docs/screenshots/10-mobile-animal.jpg" alt="手机动物近景" width="30%" />
  <img src="docs/screenshots/11-mobile-quiz.jpg" alt="手机互动问答" width="30%" />
</p>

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

## 线上极速构建 / Optimized web build

在线版与离线单 HTML 版共用游戏源码。线上首屏仅加载太阳系预览纹理；点进星球详情、地球或地貌时才加载相应资源，普通话录音在实际播放时请求。纹理优先 WebP，科学数据与法线贴图保留原像素数据；录音为兼容移动浏览器的 40kbps 单声道 MP3。原始素材不被覆盖。

需安装 Python 3、Pillow 和 FFmpeg（含 ffprobe）、Node.js 22+：

```bash
npm ci
python3 -m pip install Pillow
npm run optimize:web
npm run build:web
npm run test:web
```

部署 `web-build/` 目录即可，资源带内容哈希并设置长期缓存，HTML 入口重新验证缓存。`optimized/` 与 `web-build/` 是可重建输出，不提交到 Git。构建不需要云端密钥。手机界面阻止浏览器长按选中文字和原生菜单，同时保持触控与缩放；背景音乐默认打开，在首次真实用户操作后启动，音量和主声音开关保留，主动关闭后的设置随浏览器记忆。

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
