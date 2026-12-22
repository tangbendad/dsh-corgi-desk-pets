# 柯基桌面宠物 · dsh-corgi-desk-pets

把照片里的两只柯基抠成透明素材，作为一对**悬浮在 DSH 窗口内、可拖动**的桌面宠物。它们注册在全局悬浮层 `shell.overlay`，因此新会话空白首屏、已有对话和其他页面都能看到。

![双柯基透明抠图与剪影预览](preview.jpg)

当前版本：`1.2.0`；DSH 兼容范围：`^0.3.0-rc.4`（0.3.x）。

## 安装

### 插件市场（收录后）

在 DSH 的 **插件 → 插件市场**（`dshmarket`）中搜索 `柯基桌面宠物` 或 `dsh-corgi-desk-pets`，点击安装即可。

如果使用 DSH 自带的 **插件 → 发现**，先在索引源添加 `https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json`。

### 直接从 GitHub 安装

在 **插件 → 添加插件 → 安装第三方插件** 中输入：

```text
github:tangbendad/dsh-corgi-desk-pets
```

或者把仓库克隆到本地后，在 **添加插件** 中选择仓库目录。命令行等价写法：

```sh
dsh plugin --profile desktop add github:tangbendad/dsh-corgi-desk-pets
```

## 拖动与悬浮

- 默认悬浮在 DSH 窗口右下角；按住任意一只柯基拖动即可移动整对宠物，松手后位置写入浏览器本地存储（`corgi-desk-pets.position.v1`）。
- 拖动有 4px 阈值，避免轻点误触；拖动范围始终被夹在窗口可视区域内，窗口缩放时也会重新夹回。
- 透明背景与两只狗之间的空隙点击穿透；只有两只狗自身接收指针事件，悬停显示 `grab`，拖动中显示 `grabbing`。
- 在输入框、侧栏或任何页面位置都能拖动；拖动不会修改输入框内容，也不会发送任何消息。

## 状态

| 状态 | 触发方式 | 画面 |
| --- | --- | --- |
| 输入中 | 可编辑控件发生真实文字变化（键入、删除、粘贴、输入法组合） | 两只柯基在各自脚掌处上下同步左右摇摆（约 ±4.4°，两只幅度略有差别） |
| 静态 | 停止输入并完成收势后 | 照片保持完全静止，不运行 CSS 动画或逐帧脚本 |
| 长时间休眠 | 连续 3 分钟没有按键、点击、滚动或文字输入 | 彩色照片渐变成黑色剪影，剪影进入轻微呼吸 |
| 唤醒 | 休眠时再次按键、点击、滚动或输入文字 | 两只柯基一前一后（右狗晚 140ms）下蹲、弹起；彩色照片从剪影里弹出复色，1.8 秒内恢复原样。若弹跳期间输入过文字，落地后会继续摇摆一段再静止 |

## 行为与隐私

- 只有文字真正变化才触发摇摆：方向键、Shift/Ctrl、Esc 等不产生文字的按键只算“活动”，不会让宠物摇摆。
- 活动监听只在页面捕获阶段监听 `keydown`、可编辑控件的 `input`／输入法组合、`pointerdown` 和 `wheel`；组件卸载时全部移除。拖动处理器只阻止拖动时的文本选择，不会阻止其他事件的传播。
- 页面重新可见时会对齐休眠计时器，但不会把“切回页面”当成活动；后台节流导致休眠计时 overdue 时，下一次活动仍会先补上弹跳。
- 遵循系统“减少动态效果”设置并实时响应变化：开启时只切换照片/剪影，不播放摇摆和弹跳。
- 两张透明素材以 data URL 内嵌在 `client.js` 中，无外链、无网络请求、无额外依赖；不会读取草稿、消息或其他插件的数据。
- 对辅助技术仍视为纯装饰（`aria-hidden`），不进入 Tab 顺序；指针拖动是附加的可选交互，没有可见界面文字。

## 文件与开发

发布包包含已构建的 `client.js`，无需在安装时编译。源码、状态机、构建脚本与测试在 `dev/`：

```sh
node dev/build-client.mjs
node --test dev/tests/pet-state.test.mjs dev/tests/build.test.mjs
node --check client.js
npm pack --dry-run
```

- `index.js`：Host 半（无运行逻辑，仅提供 bundle 行）
- `client.js`：由 `dev/client.template.js`、`dev/pet-state.js` 和两张 PNG 构建的浏览器模块
- `dog_left_2x.png` / `dog_right_2x.png`：透明抠图（2x，显示高度 92px / 98px）
- `icon.png`：左狗抠图头部生成的 256px 插件图标
- `cordis.patch.yml`：bundle 挂载：`id: corgi-desk-pets`
- `locale/zh.json`、`locale/en.json`：插件管理器中英双语标题与说明

## 停用与移除

在 **插件** 页关闭“柯基桌面宠物”即可暂时停用；卸载 bundle 即彻底移除。已保存的拖动位置只是一条浏览器 localStorage 记录，不包含其他数据。

---

**English.** Two transparent corgis from a photo float in DSH's frame-wide overlay. Drag either dog to move the pair; the position is stored locally. They sway while you type, stay still when idle, become black silhouettes after three minutes without input/click/scroll, and bounce back as photos on the next activity. The plugin works in DSH 0.3.x, has no runtime dependencies, and never sends data over the network.
