# 光影来信 · 午后电台

[从窗边开始](https://deng-jjq.github.io/letters-in-light/) · [自由视角](https://deng-jjq.github.io/letters-in-light/?view=desk) · [翻开手账](https://deng-jjq.github.io/letters-in-light/?view=book&page=4) · [直接涂鸦](https://deng-jjq.github.io/letters-in-light/?view=draw&page=4) · [听收音机](https://deng-jjq.github.io/letters-in-light/?view=radio)

窗边的相机、手账里的小事，还有五首歌。滚动或按空格播放开场，选一台相机按下快门。翻到手账第 4 至 7 页，点「编辑本页」就能画画、拼贴和调整照片。读完信，点信封去听歌。

![涂鸦手账与编辑入口](studio/qa/spread.jpg)

### 本机打开

使用 Node.js 24。在 Windows 上双击 [打开午后电台.cmd](打开午后电台.cmd)，其他系统在仓库根目录运行 `node studio/start.cjs`，打开输出的网址。观看预构建版本无需安装依赖。更多操作见[手账和电台说明](studio/README.md)。

### 编辑和发布

当前交互代码在 `studio/`。手账内容、信件和歌单分别见 [journal.json](studio/journal.json)、[letter.json](studio/letter.json) 和 [playlist.json](studio/playlist.json)。信件文字同时印在动画里，修改后要重印并更新对应帧。换歌要同时更新音轨和两份频谱数据。

在干净的工作副本中运行以下命令。输出目录为 `dist/`，再次导出前先归档上一次的输出。

```sh
npm ci --prefix studio
npm run --prefix studio build
npm run --prefix studio check
npm run --prefix studio export
npm run --prefix studio check:export
```

推送到 `main` 会触发 [Pages 发布检查](https://github.com/Deng-jjq/letters-in-light/actions/workflows/pages.yml)。通过检查后才会更新网页。导出的目录可以放在域名根目录或子路径，详见[迁移步骤](publish/README.md)。

收藏、涂鸦、拼贴和本机加入的照片保存在当前浏览器里。更换域名、设备或浏览器后，这些编辑不会自动跟过去。此仓库包含个人影像和录音，请勿擅自转载。

<details>
<summary>初版窗边动画的制作记录</summary>

以下说明对应早期的本地工程。历史视频、Blender 导出、旧版单文件网页和渲染缓存只保留在原制作环境中。当前版本的构建和部署请使用上面的命令。

本目录是一份独立的本地网页。原相册 `../memory-album/index.html` 和前一版开场 `../opening-study/Opening-B.html` 保持原样。网页包含私人照片，预览服务只绑定本机。

## 观看

- Windows 下双击 [打开光影来信.cmd](打开光影来信.cmd)，即可启动或复用本机服务并打开[按需加载版](http://127.0.0.1:5177/)。重启电脑后重新双击即可。也可以在本目录运行 `node web/serve.cjs 5177`。
- 如果本机服务无法启动，启动器会打开[离线版 Window.html](Window.html)。也可以直接双击这个文件观看，首次打开需要读入完整的横竖屏影像和六张照片。
- 开场桌上的粉色手账始终合着。往下滚动，视线从两张散放的相片移到相机。镜圈顺时针转过 80°，2.8 对齐后，窗光从镜片延伸到黄铜转盘。向上滚动沿原路返回。右上角可以播放、暂停或跳过开场。空格可控制播放，Esc 可跳过。
- 在转盘滚动、左右拖动、使用方向键或点缩略图选择相机。按机身快门，或用「按下快门」查看专属照片。点相纸查看原图。自动轮播只切换相机，收藏保存在当前浏览器。
- 到第六台，继续向下滚动，或点「回到书桌」。小屏幕上按钮写着「收进手账」。如果已经按过快门，选「收进手账」后，刚吐出的那张相纸会滑进封面下。镜头停在合着的手账上。
- 手账平放在原来的桌面，书脊在右。轻点封面或向右拖动翻开，往左拖可回翻，松开时会根据拖动距离和速度落页。也可以用滚轮、方向键、页签或下方按钮。依次读到第 6 和 5 张、第 4 和 3 张、第 2 和 1 张，最后是信纸。轻点相片读故事，点「相片一览」查看全部与收藏。
- 翻到信纸时可以展开阅读，继续往下回到窗边。最后可以重看开场或去第一台相机。系统启用减少动态效果时，直接进入普通相册、时间轴和信件。

## 本地文件

| 文件 | 用途 |
| --- | --- |
| [preview/](preview/) | 开箱可用的静态站点，保留 index.html 与 film/ 的相对位置 |
| [横屏演示](Window-Journey.mp4) · [竖屏演示](Window-Journey-Portrait.mp4) | 同一段无声演示，完整走过窗边、六台相机、相纸、翻页、读信和回望 |
| [Window.mp4](Window.mp4) · [Window-Portrait.mp4](Window-Portrait.mp4) | 16 秒开场，24 帧每秒，横屏 1920 × 1080，竖屏 900 × 1600 |
| [Window-Compare.html](Window-Compare.html) | 旧版与新版横竖屏截图对照 |
| [Window-Storyboard.jpg](Window-Storyboard.jpg) · [分镜册](output/pdf/Window-Storyboard.pdf) | 12 个机位的横竖屏分镜，时间码对应全程演示 |
| [Window.blend](Window.blend) · [Window-Portrait.blend](Window-Portrait.blend) | 窗边、窗纱、郁金香、机身、光圈和顺转镜圈的三维工程 |
| [Window-Return.blend](Window-Return.blend) · [Window-Return-Portrait.blend](Window-Return-Portrait.blend) | 相纸、手账、书页形变、钢笔和读信后回到窗边的三维工程 |

## 制作方式

开场和收尾由 Blender Cycles 渲染。人物肩背、发辫、皮革、内镜、光圈、花瓶和书页都有真实几何。焦点随视线移动，文字和照片随纸张弯曲。横竖屏各有 331 帧开场、393 帧桌面、31 帧带透明通道的相纸和 3 张转盘材质。开场与读信后各有一段 7 秒的窗边微风循环。网页使用 Canvas 按进度解码并双向播放。在转盘上，机械刻度和相机响应实时输入。照片、书页和丝带书签的可点击范围来自同一机位的三维投影。网页根据每帧采集的九个纸面点，推算手指位置对应的翻页角度。

开场静止时，按需加载版请求首帧及至多三帧预取和待机视频。浏览器启用省流量模式时只请求首帧。片尾循环到达窗边才加载，省流量模式保持最后一帧。单张图片丢失时使用邻帧，连续图片缺失时会回退到仍能操作的相册或时间轴。浏览器旋转屏幕时重新选择取景，保留当前位置。

## 重建

1. 使用 PowerShell 7、Blender 4.5.9 LTS、Node.js 24、FFmpeg 和 Chromium。执行 `npm install` 安装开发依赖。FFmpeg 默认使用上一版的本地安装。可以用 `FFMPEG` 和 `CHROMIUM_PATH` 指定程序路径。分镜册还使用 Python、ReportLab、pypdf、pdftoppm 和 Windows 中文字体。
2. 在本目录执行 `./render.ps1`。可用 `-Blender` 指定程序，默认读取 `.tools/blender.exe`。无 OptiX 时可用 `-CPU`。可以选 `-Pass Dial` 仅渲染转盘、`-Pass Turn` 仅更新镜圈、`-Pass Return` 渲染桌面和相纸、`-Pass Epilogue` 渲染片尾微风。脚本跳过已有帧。更换场景前先将对应的旧帧另存，包括 `working/brotake` 和 `working/brotall` 中优先使用的镜头段。
3. 下面的检查从文件读取内嵌照片，验证镜圈角度、落点、弯曲、投影和构图，并写出横竖屏照片、封面、书签与翻页轨迹的坐标。工程文件只在重新渲染时使用。

```powershell
foreach ($suffix in @('', '-Portrait')) {
  & ./.tools/blender.exe -b --factory-startup "Window$suffix.blend" --python-exit-code 1 -P checks/scene.py
  & ./.tools/blender.exe -b --factory-startup "Window-Return$suffix.blend" --python-exit-code 1 -P checks/return_scene.py
}
node post/develop.cjs wide 0:331 -f
node post/develop.cjs tall 0:331 -f
node post/develop.cjs air 0:168 -f
node post/develop.cjs airp 0:168 -f
node post/develop.cjs coda 0:168 -f
node post/develop.cjs codap 0:168 -f
node post/air.cjs
foreach ($suffix in @('', 'p')) {
  node post/develop.cjs "brass$suffix" 0,14,25 -f
  node post/develop.cjs "desk$suffix" 0:393 -f
  node post/develop.cjs "print$suffix" 0:31 -f
}
npm run build
npm run plates
npm run film
npm run journey
npm run journey -- --portrait
npm run frames
python post/storyboard.py
pdftoppm -jpeg -jpegopt quality=96 -f 1 -l 1 -singlefile -scale-to 2270 output/pdf/Window-Storyboard.pdf Window-Storyboard
```

只改交互时，可直接用 `npm run review` 刷新按需加载版，或用 `npm run build` 同时更新离线版。样式改变后，用 `npm run plates` 重新采集开场标题与转盘接入的 53 个实际画面，再导出影片。每次构建会验证旧相册的结构。

## 验收

- `npm run check` 检查原相册、屏幕适配、逐帧曝光、待机循环、离线媒体的字节一致性和原有相机交互。
- `npm run check:interaction` 检查旋转屏幕、触屏惯性、键盘、减弱动态效果、图片延迟与资源缺失。
- `node checks/pages.cjs` 逐帧检查两个机位的相纸透明度、合成色差、重复画面及曝光变化。
- `npm run check:book` 测试相纸衔接、合着的封面、左右拖动、书签、反向滚动、六个故事、横竖屏切换、读信、片尾微风和重看。
- 本机服务已启动时，`npm run check:browser -- --http --framing --play --cadence` 核对播放帧序，`npm run check:browser -- --http --book` 验证实际网页，`npm run compare` 更新离线对照页。触摸验证使用 Chromium 的手机视口和触控模拟。

`working/before-return/` 和 `working/daylight-source/` 保存之前的工程与网页快照，`working/return/` 保留前一版网页与影片。使用 `node post/journey.cjs --cover-only` 可单独导出截至合起的封面这一段。设置 `$env:WINDOW_STAGE='working/closed'` 可以把网页和影片输出到单独目录。截图目录可由 `WINDOW_CHECKS` 指定。本机服务始终读取 `preview/`，不会暴露工作目录或其他私人内容。

</details>
