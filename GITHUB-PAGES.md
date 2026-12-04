# 推送到 GitHub Pages

仓库已经初始化好、提交好了，只剩「推送」这一步。推送需要 GitHub 授权，这一步必须由你的账号完成，我无法代劳。

## 已经准备好的

- ✅ git 仓库已初始化（分支 `main`）
- ✅ 两次提交已完成，43 个文件
- ✅ 站点在 `docs/` 目录，已配好 `.nojekyll`
- ✅ `.gitattributes` 已设（Windows 的 CRLF 不会弄坏 macOS 上的脚本）
- ✅ Service Worker 已验证（4 个监听器、6 项缓存正常）
- ✅ 子路径 `/xiaozhangben/` 下访问全部 200，渲染正常

## 你需要做的（3 步）

### 第 1 步：在 GitHub 建仓库

1. 打开 https://github.com/new
2. **Repository name** 填：`xiaozhangben`
3. 选 **Public**（Pages 免费版必须公开）
4. ⚠️ **不要**勾选 "Add a README file"
5. 点 **Create repository**

### 第 2 步：推送

双击运行：

```
push-to-github.bat
```

它会问你 GitHub 用户名，然后自动推。**第一次会弹出浏览器让你登录授权**，点批准就行。

或者手动执行（把 `你的用户名` 换成实际的）：

```bat
git remote add origin https://github.com/你的用户名/xiaozhangben.git
git push -u origin main
```

推送时会要求输入凭据。**密码处要填 Personal Access Token，不是你的登录密码**：

1. 打开 https://github.com/settings/tokens
2. **Generate new token (classic)**
3. Note 随便填（比如 `xiaozhangben`），Expiration 选 90 天
4. 勾选 **`repo`** 权限
5. 生成后复制那一串 `ghp_xxxxx`
6. 在终端的密码提示处粘贴（输入时不显示字符，是正常的）

### 第 3 步：开启 Pages

1. 打开 `https://github.com/你的用户名/xiaozhangben/settings/pages`
2. **Source** 选 `Deploy from a branch`
3. **Branch** 选 `main`，目录选 **`/docs`**
4. 点 **Save**
5. 等 1~2 分钟，刷新页面

你的地址就是：

```
https://你的用户名.github.io/xiaozhangben/
```

## 装到 iPhone

1. **Safari** 打开上面那个地址（必须 Safari，Chrome 不行）
2. 点底部中间的 **分享** 按钮 ↑
3. 往下滑，选 **添加到主屏幕**
4. 命名「小账本」，点 **添加**
5. 桌面上就有图标了，点开是全屏 App

断网也能用，因为 Service Worker 把资源全缓存了。

## 以后更新

改了代码之后：

```bat
git add -A
git commit -m "改了什么"
git push
```

等 1~2 分钟自动生效。

⚠️ **如果改了 `docs/app.js`，记得把 `docs/sw.js` 里的 `VERSION` 改一下**（比如 `xzb-v1` → `xzb-v2`），否则手机上会一直用缓存的旧版本。

## 常见问题

**推送报 403 / authentication failed**
Token 没勾 `repo` 权限，或者粘贴时带了空格。重新生成一个。

**Pages 一直显示 404**
- 确认 Branch 目录选的是 `/docs` 不是 `/root`
- 确认 `docs/index.html` 存在
- 等够 2 分钟，首次发布慢

**手机上添加到主屏幕后是白屏**
Safari 缓存问题。删掉桌面图标，清一次 Safari 数据，重新添加。

**手机上数据不见了**
数据存在 Safari 的 localStorage 里。清理 Safari 数据会清掉。**建议定期用 App 里的「导出 CSV」备份。**

## 仓库结构

```
xiaozhangben/
├── docs/                       ← GitHub Pages 从这里发布
│   ├── index.html
│   ├── app.js
│   ├── sw.js
│   ├── manifest.json
│   ├── icon-192.png
│   ├── icon-512.png
│   └── .nojekyll
├── pwa/                        同一份内容（本地开发用）
├── XiaoZhangBen/               SwiftUI + WidgetKit 原生工程
├── .github/workflows/
│   └── build-ipa.yml           云端编译 IPA（想要原生版时用）
├── start-local.bat             本地起服务
├── push-to-github.bat          推送助手
├── install-to-iphone.bat       签名安装助手
├── INSTALL.md                  三种装法对比
└── ledger-standalone.html      单文件版
```