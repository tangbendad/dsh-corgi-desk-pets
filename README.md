# 柯基桌面宠物 · Corgi desk pets

`dsh-corgi-desk-pets` 把用户照片里的两只柯基抠成透明素材，作为一对**悬浮在 DSH 窗口内、可拖动**的桌面宠物。它们注册在全局悬浮层 `shell.overlay`，因此新会话空白首屏、已有对话和其他页面都能看到。

当前版本 **1.4.0**，`engines.dsh` 为 `^0.4.0-rc.2`，已按 DSH 0.4.0-rc.2 验证。

![预览](preview.jpg)

## 拖动与悬浮

- 默认悬浮在窗口右下角；按住任意一只柯基（或赛车画面）拖动即可移动整对宠物，松手后位置写入浏览器本地存储（`corgi-desk-pets.position.v1`），下次打开继续使用。
- 拖动有 4px 阈值，避免轻点误触；拖动范围始终被夹在窗口可视区域内，窗口缩放时也会重新夹回。
- 透明背景和两只狗之间的空隙点击穿透；只有两只狗自身接收指针事件，悬停显示 `grab`，拖动中显示 `grabbing`。
- 在输入框、侧栏或任何页面位置都能拖动；拖动不会修改输入框内容，也不会发送任何消息。

## 交互与状态

| 交互 / 状态 | 触发方式 | 画面 |
| --- | --- | --- |
| 打字赛车 | 任意可编辑文本框发生真实文字变化（键入、删除、粘贴、输入法组合） | 两只柯基**一起开上卡丁车**：从原片抽取的 51 帧以**一张连体抠图**播放（8 列×7 行精灵图，约 10fps 循环），两辆车在每一帧都保持原本相接的姿态，不再拆成左右两张图，也没有文字气泡；停止输入约 1.3 秒后恢复站立 |
| 单击微笑 | 单击（按下后原地松开）任意一只柯基 | 两只柯基同时换成 AI 微笑表情（吐舌开心笑），约 1.6 秒 |
| 双击换肤 | 快速双击任意一只柯基 | 整对换装：原皮 → **新年唐装** → **赛车服** → 原皮；选择保存在本地存储 |
| 静态 | 停止输入并完成收势后 | 照片保持完全静止，不运行 CSS 动画或逐帧脚本 |
| 长时间休眠 | 连续 3 分钟没有按键、点击、滚动或文字输入 | 站立照片渐变成**睡衣闭眼表情**（粉色兔子 + 蓝色星星睡衣），轻微呼吸 |
| 唤醒 | 休眠时再次按键、点击、滚动或输入文字 | 两只柯基一前一后（右狗晚 140ms）下蹲、弹起；彩色照片从睡衣图里弹出复色，1.8 秒内恢复原样。若在弹跳期间输入过文字，落地后会先赛车一段再静止 |

## 行为细节

- 对辅助技术仍视为纯装饰（`aria-hidden`），不进入 Tab 顺序；指针拖动是附加的可选交互，没有可见的界面文字。
- 活动监听只在页面捕获阶段监听 `keydown`、可编辑控件的 `input`／输入法组合、`pointerdown` 和 `wheel`，不会阻止事件默认行为或冒泡（拖动处理器除外）；组件卸载时全部移除。
- **只有文字真正变化才触发赛车/摇摆**：方向键、Shift/Ctrl、Esc 等不产生文字的按键只算“活动”。
- 页面重新可见时会重新对齐计时器；后台节流导致休眠计时 overdue 时，下一次活动仍会先补上 `sleeping → waking` 的弹跳。
- 遵循系统“减少动态效果”设置：开启时不播放赛车/摇摆/弹跳，只保留静态的站立/微笑/睡衣图片切换。
- 图片以 data URL 内嵌在 `client.js` 中，无外链、无网络请求、无额外依赖；不会读取草稿、消息或其他插件的数据。
- 阈值与时长定义在 `dev/pet-state.js` 的 `PET_TIMING`；皮肤顺序在 `PET_SKINS`。

## 文件

- `index.js`：Host 半（无运行逻辑，仅提供 bundle 行）
- `client.js`：由 `dev/client.template.js`、`dev/pet-state.js` 和全部素材构建的单文件浏览器模块（约 2.6 MB，所有表情/皮肤/动画帧内嵌）
- `dog_left_2x.png` / `dog_right_2x.png`：原皮透明抠图（2x）
- `dog_left_smile_2x.png` / `dog_right_smile_2x.png`：点击微笑表情（2x）
- `dog_left_sleep_2x.png` / `dog_right_sleep_2x.png`：睡衣睡觉表情（2x）
- `dog_left_skin1_2x.png` / `dog_right_skin1_2x.png`：新年唐装皮肤（2x）
- `dog_left_skin2_2x.png` / `dog_right_skin2_2x.png`：赛车服皮肤（2x）
- `race_pair_sheet.webp`：连体卡丁车打字动画精灵图（8 列×7 行，51 帧，2x，透明 WebP）
- `icon.png`：256px 插件图标
- `cordis.patch.yml`：bundle 挂载：`id: corgi-desk-pets`
- `locale/zh.json`、`locale/en.json`：插件管理器中英双语标题与说明

工程源码在 `dev/`：`client.template.js`、`pet-state.js`、`tests/`、`build-client.mjs`。

## 构建与验收

在仓库根目录执行：

```powershell
node dev/build-client.mjs
node --test dev/tests/pet-state.test.mjs dev/tests/build.test.mjs
node --check client.js
```

## 停用与移除

- **暂时停用**：Plugins 页关闭“柯基桌面宠物”，或把 bundle `dsh-corgi-desk-pets` 设为停用。
- **彻底移除**：Plugins 页卸载 bundle。已保存的拖动位置与皮肤选择只是两条浏览器 localStorage 记录。
- **回改前的版本**：备份位于 `D:\KimiOtherSession\corgi-pet\backup\`。

---

**English summary.** Two transparent corgis cut out from the user's photo float in DSH's frame-wide overlay (`shell.overlay`). Drag either dog to move the pair (saved locally). Typing swaps them into a single, connected 51-frame AI kart-racing cutout with both karts kept together in every frame and no speech bubble; a click makes them smile; a double-click cycles original / New Year suit / racing suit (saved). After three minutes without input they doze off in pajamas and bounce back on the next activity. The effect respects reduced motion and never reads or sends message content.
