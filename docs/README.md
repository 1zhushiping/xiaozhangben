# 小账本

从微信钱包「记账本」摘出来的独立记账 App。纯本地、不联网、不上传。

## 直接用

**https://你的用户名.github.io/xiaozhangben/**

iPhone 上：
1. Safari 打开上面这个地址
2. 点底部「分享」按钮 ↑
3. 选「添加到主屏幕」
4. 桌面出现图标，之后点开就是全屏 App，断网也能用

⚠️ 必须用 **Safari**。Chrome 添加到主屏幕在 iOS 上不工作。

## 功能

- 三类账：支出 / 收入 / 不计入（转账、信用卡还款不该算进消费）
- 记一笔：分类九宫格 + 数字键盘，用完即走
- 明细：按月查看，按日分组，长按删除
- 图表：分类占比环图、分类排行、近六个月趋势
- 预算：设月度预算，超 90% 变黄，超支变红
- **导入微信账单**：**Excel(.xlsx) 或 CSV 都能直接导入**，按交易单号去重
- 导出 CSV：随时备份
- 离线可用：Service Worker 缓存全部资源

## 关于「和微信同步」

微信没有向第三方开放个人账单接口，任何 App 都读不到你钱包里的流水。本 App 走唯一合规路径：**导入微信导出的账单**。

导出路径：

```
微信 → 我 → 服务 → 钱包 → 账单
  → 右上角「···」→ 账单下载
  → 「用于个人对账」→ 选时间 → 填邮箱 → 验证身份
  → 邮件收压缩包（密码发到「微信支付」公众号）
  → 解压出文件（Excel 或 CSV 都行）→ 在 App 里「从微信账单同步」导入
```

重复导入不会重复记账，已全额退款会自动剔除。

## 数据在哪

存在浏览器的 localStorage 里，只在这台设备上。

- **不会上传到任何服务器**
- 清理 Safari 数据会丢失，请定期用「导出 CSV」备份
- 换设备：导出 CSV，在新设备上手动录入或写个导入脚本

## 本地开发

```bash
cd docs
python -m http.server 8080
# 打开 http://127.0.0.1:8080
```

注意：直接双击 `index.html`（file://）时 Service Worker 不工作，必须走 http。

## 原生版本

`XiaoZhangBen/` 目录是 SwiftUI + WidgetKit 的完整 Xcode 工程，带 iOS 桌面小组件。需要 Mac + Xcode 才能编译，详见那边的 README。

## 文件

```
docs/
├── index.html      页面结构
├── app.js          全部逻辑
├── sw.js           Service Worker（离线缓存）
├── manifest.json   PWA 清单
├── icon-192.png
└── icon-512.png
```

## 第三方资源与许可

本项目的分类图标来自 **Lucide Icons**，采用 ISC + MIT 双许可。

> Lucide Icons — Copyright (c) 2026 Lucide Icons and Contributors
> ISC License: Permission to use, copy, modify, and/or distribute this software
> for any purpose with or without fee is hereby granted, provided that the above
> copyright notice and this permission notice appear in all copies.
>
> 部分图标源自 Feather（Copyright (c) 2013-present Cole Bemis），MIT License。

图标以 SVG path 形式内联在 `app.js` 的 `CAT_ICON_SVG` 与 `SET_ICON_SVG` 中，
未做视觉修改，仅将 `stroke-width` 由 2 调整为 1.75 以适配界面。

## 相关文档

| 文档 | 说明 |
|---|---|
| `USER-GUIDE.md` | **安装与使用说明**（用户向，iOS / 安卓步骤、常见问题） |
| `CHANGELOG-20261206.md` | v21 更新说明（团队向，含可直接转发的速览） |
| `OPEN-SOURCE-BENCHMARK.md` | 9 个开源记账 App 功能对比 |
| `CODE-REUSE.md` | 开源项目许可证核实（哪些代码可用） |
| `ART-RESOURCES.md` | 图标与美术资源库 |
| `DESIGN-REVIEW.md` | 排版量化诊断与改进方向 |
| `SMART-CATEGORY.md` | 智能分类规则说明 |
| `INSTALL.md` | ⚠️ **已过时**（原生侧载方案，与当前 PWA 无关） |
