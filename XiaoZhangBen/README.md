# 小账本 · Xcode 工程

从微信钱包「记账本」摘出来的独立记账 App。SwiftUI 原生，含桌面小组件。

## 先说清楚三件事

**1. 这个工程必须在 Mac 上编译。**
iOS 应用只能用 Xcode 编译，这是苹果的工具链限制，绕不过去。浏览器里的「云端 Mac」是界面模拟，不能编译。
不想借 Mac 的话，可以推到 GitHub 用免费的 macOS runner 编译（`.github/workflows/build-ipa.yml` 已经写好）。

**2. 微信账单不能实时同步。**
微信没有向第三方开放个人账单的读取接口，任何 App 都读不到你钱包里的流水。本 App 走的是唯一合规路径：**导入微信导出的账单 CSV**，按交易单号去重，重复导入不会重复记账。

**3. 没有 Mac 也能先看效果。**
`pwa/` 目录是完整可交互的网页版，Safari 里「添加到主屏幕」就是全屏离线 App，同样支持导入微信账单。不需要 Apple ID，不会过期。

---

## 关于签名与小组件（重要）

用**免费 Apple ID** 侧载时，App Group 很可能被剥离，导致小组件读不到数据。实测和社区反馈都指向同一个结论：

| 签名方式 | 主 App | 桌面小组件 | 有效期 |
|---|---|---|---|
| 免费 Apple ID + Sideloadly | ✅ 正常 | ❌ 大概率不可用 | 7 天 |
| 付费开发者账号（$99/年）+ Sideloadly | ✅ | ✅ | 1 年 |
| Xcode + 免费 Apple ID | ✅ | ✅（需登录账号，Xcode 会代为配置） | 7 天 |
| Xcode + 付费账号 | ✅ | ✅ | 1 年 |
| App Store 上架 | ✅ | ✅ | 永久 |

代码里对 App Group 做了三重兜底（`LedgerStore.swift` 的 `effectiveIdentifier`）：会尝试读侧载工具注入的 `ALTAppGroups`，读不到再退回默认组名，最后退回 App 沙盒。**完全拿不到共享容器时 App 不会崩，只是小组件显示空数据。**

---

## 在 Mac 上跑起来

### 准备

```bash
# 1. 装 Xcodegen（把 project.yml 转成 .xcodeproj）
brew install xcodegen

# 2. 装 Xcode（App Store 搜 Xcode，或 developer.apple.com 下载）
```

### 生成并打开工程

```bash
cd XiaoZhangBen
xcodegen generate
open XiaoZhangBen.xcodeproj
```

### 配置签名（关键）

1. 在 Xcode 里选中 **XiaoZhangBen** target → Signing & Capabilities
2. **Team** 选你的 Apple ID（免费账号也行）
3. Bundle Identifier 如果冲突，改成你自己的，比如 `com.你的名字.ledger`
4. **两个 target 都要改**：`XiaoZhangBen` 和 `XiaoZhangBenWidget`

### 验证 App Group

这是 App 和小部件共享数据的关键，配错了小组件会一直显示 0。

1. 两个 target 的 Signing & Capabilities 里都应该有 **App Groups**
2. 组名必须是：`group.com.qiuxiaozhangben.ledger`
3. 如果 Xcode 报红，点 **+** 重新添加同名组，然后把这一行同步改掉：

```swift
// Sources/Shared/LedgerStore.swift
public static let identifier = "group.com.你的名字.ledger"
```

同时改两个 entitlements 文件里的字符串，以及 `project.yml` 里的两处。

### 装到 iPhone

1. iPhone 用数据线连 Mac
2. Xcode 顶部设备选择器里选你的 iPhone
3. 按 **⌘R**
4. 首次会提示「不受信任的开发者」→ iPhone 上：设置 → 通用 → VPN与设备管理 → 信任
5. **免费开发者账号的 App 7 天后过期**，到期重新 ⌘R 一次

### 加桌面小组件

App 装上后：

1. 长按 iPhone 桌面空白处 → 左上角 **+**
2. 搜索「小账本」
3. 选尺寸：小（今日花费+预算条）/ 中（左花费右最近 3 笔）/ 大（全都要）

---

## 工程结构

```
XiaoZhangBen/
├── project.yml                     Xcodegen 配置（生成 .xcodeproj 用）
├── README.md                       本文件
└── Sources/
    ├── Shared/                     ★ App 与小组件都编译这一层
    │   ├── Models.swift            LedgerRecord（SwiftData）、分类、金额格式化
    │   ├── LedgerStore.swift       App Group 容器、配置存储、统计
    │   ├── Theme.swift             手账纸感主题（色板/纸纹/胶带/预算条）
    │   └── WeChatBillParser.swift  微信账单 CSV 解析器 + 去重导入
    ├── App/                        ★ 主应用
    │   ├── XiaoZhangBenApp.swift   入口 + 小组件刷新
    │   ├── RootView.swift          三 Tab 框架 + 底部导航
    │   ├── DetailView.swift        明细页（金额卡/预算/按日分组）
    │   ├── RecordSheet.swift       记一笔面板（分类九宫格+数字键盘）
    │   ├── ChartView.swift         图表页（环形图/排行/趋势）
    │   ├── MineView.swift          我的（预算/分类/导入导出/小组件预览）
    │   ├── BillImportView.swift    微信账单导入界面
    │   ├── CategoryManagerView.swift 分类增删
    │   ├── XiaoZhangBen.entitlements
    │   └── Assets.xcassets/        图标与强调色
    └── Widget/                     ★ WidgetKit 扩展
        ├── WidgetBundle.swift      扩展入口
        ├── XiaoZhangBenWidget.swift 小/中/大三种尺寸
        └── XiaoZhangBenWidget.entitlements
```

---

## 微信账单怎么导出

```
微信 → 我 → 服务 → 钱包 → 账单
  → 右上角「···」→ 账单下载
  → 选「用于个人对账」
  → 选时间范围
  → 填邮箱
  → 验证身份（支付密码或人脸）
  → 等邮件（10~30 分钟）
  → 邮件里的压缩包，解压密码发到「微信支付」公众号
  → 解压出 CSV → 在 App 里「从微信账单同步」导入
```

文件结构（代码按这个解析）：

```
第 1~16 行   说明信息
第 17 行     表头：交易时间,交易类型,交易对方,商品,收/支,金额(元),支付方式,当前状态,交易单号,商户单号,备注
第 18 行起   数据
```

解析规则：
- 表头用**模糊匹配**，不写死列序号（微信换过格式）
- 金额去掉 `¥` 和千分位逗号
- `收/支` 为「收入」记收入，其余记支出
- 转账 / 信用卡还款 / 零钱存取 → 记为「不计入」
- **已全额退款**的支出直接丢弃，不计入消费
- 用「交易单号」去重，重复导入安全

---

## 数据和隐私

- 账目存在 SwiftData，容器在 App Group 共享目录
- 分类和预算存 App Group 的 UserDefaults
- 全部在本机，不联网、不上传、无账号体系
- 想排错时可以打开 **Xcode → Window → Devices** 看 App 容器里的 `XiaoZhangBen.store`

---

## 已知限制

| 限制 | 说明 |
|---|---|
| 不能实时同步微信 | 微信不开放接口，只能导入导出的账单 |
| 免费账号 7 天过期 | 苹果的限制，付费开发者账号（¥688/年）才长期有效 |
| 小组件刷新 | 系统控制在 15~30 分钟一次，App 内改动会立即刷新 |
| 单文件单笔删除 | 分类被删除后，旧记录显示「已删除」，重新选分类即可 |

---

## 设计规范

| 项 | 值 |
|---|---|
| 纸底 | `#F7F0E1` |
| 卡片 | `#FFFDF8` |
| 主色（薄荷青） | `#2BC48A` |
| 主色深 | `#1FA874` |
| 正文墨色 | `#3C332B` |
| 次级文字 | `#9A8C7B` |
| 警示（超预算） | `#E0A340` |
| 危险 | `#D9534F` |
| 卡片圆角 | 16pt |
| 金额字体 | 系统圆体，等宽数字 |

风格关键词：暖调手账纸感、和纸胶带、虚线分隔、克制留白。