> ## ⚠️ 本文档已过时（2026-12-06）
>
> 这里写的是「把项目编译成原生 iOS App 并侧载到手机」的方案（Sideloadly / Xcode / 开发者账号）。
>
> **当前 App 是网页应用（PWA），不需要编译、不需要签名、不需要 Mac、不会 7 天过期。**
>
> **请改用 [`USER-GUIDE.md`](./USER-GUIDE.md)** —— 那里有 iOS 和安卓的准确安装步骤。
>
> 本文仅供将来若要做原生 App 时参考，**日常使用不要按这篇操作**。

---

# （存档）三种装到 iPhone 的办法

先看清代价，再选路线。

> 以下方案仅适用于「编译成原生 App」这条路线，与当前 PWA 无关。

| 办法 | 要不要 Mac | 要不要 Apple ID | 小组件 | 7 天过期 | 难度 |
|---|---|---|---|---|---|
| **A. 网页版装到主屏幕** | 不要 | 不要 | 没有 | 不会 | 最简单 |
| **B. 云端编译 + Sideloadly** | 不要 | 要（免费即可） | 可能没有 | 会 | 中等 |
| **C. 借一台 Mac 直接装** | 要 | 要 | 有 | 会（免费号） | 最简单但要有 Mac |

**结论：想马上能用，选 A。想要桌面小组件，只能选 C，或者花 99 美元/年买开发者账号配合 B。**

---

## A. 网页版装到主屏幕（推荐先做这个）

不用签名、不会过期、断网也能用。缺点是没有 iOS 原生小组件。

### 步骤

1. **电脑上启动服务**（手机和电脑要连同一个 Wi-Fi）

   ```bat
   cd C:\Users\14045\WorkBuddy\2026-12-03-17-53-43\pwa
   npx serve . -l 8080
   ```

   或者用 Python：

   ```bat
   cd C:\Users\14045\WorkBuddy\2026-12-03-17-53-43\pwa
   python -m http.server 8080
   ```

2. **查电脑的局域网 IP**

   ```bat
   ipconfig | findstr IPv4
   ```

   比如 `192.168.1.5`

3. **手机上用 Safari 打开**

   ```
   http://192.168.1.5:8080
   ```

   ⚠️ 必须用 **Safari**，Chrome 不行。

4. **添加到主屏幕**

   点底部中间的「分享」按钮 ↑ → 往下滑 → **添加到主屏幕** → 命名「小账本」→ 添加

5. **打开桌面上的图标**

   进去是全屏的，没有地址栏，和原生 App 一样。数据存在 Safari 的本地存储里。

### 注意

- **必须用 localhost 或局域网 IP 访问**，直接双击 `index.html` 用 `file://` 打开的话 Service Worker 不工作，没有离线能力。
- 电脑关机后手机就打不开了（因为它要连回电脑）。想让手机独立使用，得把 `pwa/` 整个目录传到能长期访问的地方，比如你自己的服务器或 GitHub Pages。
- **数据在 Safari 里，清理 Safari 数据会丢失**。定期用「导出 CSV」备份。

### 传到 GitHub Pages（让手机随时能打开，不依赖电脑）

1. 把 `pwa/` 里的 6 个文件推到 GitHub 仓库
2. 仓库 Settings → Pages → Source 选 `main` 分支 `/root`
3. 等一两分钟，用 `https://你的用户名.github.io/仓库名/` 打开

这样手机随时随地都能开，还是离线可用的。

---

## B. 云端编译 + Sideloadly 签名

不需要 Mac，但需要一个 **Apple ID**（建议专门注册一个小号，别用主账号）。

### 第一步：把代码推到 GitHub

```bat
cd C:\Users\14045\WorkBuddy\2026-12-03-17-53-43
git init
git add .
git commit -m "小账本"
git branch -M main
git remote add origin https://github.com/你的用户名/xiaozhangben.git
git push -u origin main
```

### 第二步：让 GitHub 帮你编译

1. 打开仓库 → **Actions** 标签
2. 左边选 **Build IPA** → 右边点 **Run workflow**
3. 等 5~15 分钟
4. 编译完点进去，页面底部 **Artifacts** 里下载 `XiaoZhangBen-ipa.zip`
5. 解压出 `.ipa` 文件

> 这一步用的是 GitHub 免费的 macOS 机器，不需要你有 Mac。

### 第三步：在 Windows 上签名安装

1. **装 iTunes**（微软商店搜 iTunes，装完就好，不用打开）
   —— 或者更轻的 **Apple Devices**，Sideloadly 需要它识别 iPhone
2. **装 Sideloadly**：https://sideloadly.io
3. 跑一跑我写的脚本，它会检查环境并引导你：

   ```bat
   cd C:\Users\14045\WorkBuddy\2026-12-03-17-53-43
   install-to-iphone.bat
   ```

4. 或者在 Sideloadly 里手动操作：
   - iPhone 数据线连电脑，手机上点「信任」
   - IPA 栏选刚下载的文件
   - Apple ID 栏填你的账号
   - 点 **Start**，输密码
   - 手机上：设置 → 通用 → VPN与设备管理 → 信任证书

### 第四步（重要）：小组件能不能用

**用免费 Apple ID 签名，App Group 大概率会被剥离**，结果：
- ✅ 主 App 正常，记账没问题
- ❌ 桌面小组件读不到数据，显示空

代码里我做了双重兜底（会去读侧载工具注入的 `ALTAppGroups`），但**能不能成功取决于签名工具怎么处理**。

想要小组件稳定工作，只有两条路：
- 花 99 美元/年买 Apple Developer Program
- 借一台 Mac 用 Xcode 直接装（走路线 C）

---

## C. 借一台 Mac 直接装

最省心，小组件也正常。需要 macOS + Xcode（App Store 免费下载，约 10GB）。

```bash
# 1. 装 xcodegen
brew install xcodegen

# 2. 生成工程
cd XiaoZhangBen
xcodegen generate
open XiaoZhangBen.xcodeproj
```

然后：
1. 两个 target（**XiaoZhangBen** 和 **XiaoZhangBenWidget**）都要选 Team
2. 两个 target 都要有 **App Groups** 能力，组名一致
3. iPhone 连线，选设备，⌘R

详见 `XiaoZhangBen/README.md`。

---

## 对「直接给个安装包」的回答

**iOS 没有「双击安装包就装上」这回事**，原因有三层：

1. **iOS 强制代码签名**。任何 App 在 iPhone 上运行，必须有一份 Apple 签发的、绑定到你设备或 Apple ID 的签名。没有签名 = 系统直接拒绝运行，连开发者模式都开不了。
2. **签名必须绑定 Apple ID 和设备**。所以「一个安装包发给所有人」在 iOS 上不存在（除了 App Store 和企业证书，前者要审核，后者是公司内部专用，个人拿不到）。
3. **编译只能在新版 macOS + Xcode 上做**。Windows 上没有可用的 iOS 编译链。

所以安卓那种「下载 APK 就能装」的体验，iOS 从系统层面就不给。这不是我做不出来，是苹果的设计。

**能接近「一次搞定」的只有：**
- 上架 App Store（要 99 美元/年 + 审核，但之后谁都能免费下载，永久可用）
- TestFlight（同样需要开发者账号，可邀请 100 人测试，90 天一轮）

如果你确实想长期用、还要小组件，我建议 **99 美元/年**这条路，后面上架后连签名烦恼都没有了。

---

## 文件说明

```
2026-12-03-17-53-43/
├── pwa/                          A 路线：网页版（装到主屏幕）
│   ├── index.html                页面结构
│   ├── app.js                    全部逻辑（记账/图表/账单解析）
│   ├── sw.js                     Service Worker（离线缓存）
│   ├── manifest.json             PWA 清单
│   ├── icon-192.png
│   └── icon-512.png
├── XiaoZhangBen/                 C 路线：Xcode 工程源码
├── .github/workflows/
│   └── build-ipa.yml             B 路线：云端编译 IPA
├── install-to-iphone.bat         B 路线：Windows 签名安装助手
└── ledger-standalone.html        单文件版（双击就能用，适合电脑上看）
```