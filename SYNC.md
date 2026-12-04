# 改完代码，怎么同步到手机

## 一条命令

```bash
node sync.js
```

或者双击 **`sync.bat`**。

它会自动做完这些事：

1. 检查 `docs/` 里 6 个文件是否齐全
2. 检测代理（这台机器的关键）
3. **检查 app.js 改了没，改了就把 sw.js 的 VERSION 加一**（防手机读旧缓存）
4. 列出改动清单
5. 提交 + 推送
6. 等 Pages 构建
7. **核对线上版本号是否和本地一致**，一致才算成功

## 常用参数

| 命令 | 作用 |
|---|---|
| `node sync.js` | 同步并推送 |
| `node sync.js -m "修了导出bug"` | 自定义提交说明 |
| `node sync.js --dry` | 只看会做什么，不真推 |
| `node sync.js --check` | 只查线上状态，不推送 |
| `node sync.js --keep` | 不改 VERSION（不推荐） |

## 为什么需要这个脚本

**手动 `git push` 有三个坑，脚本全帮你绕开了：**

### 坑 1：改了代码但手机还是旧界面

Service Worker 会把资源缓存在手机上。`VERSION` 不变的话，浏览器认为没更新，一直用旧缓存。

脚本会自动检测哪些文件改动需要换版本：

| 改了这些 | 处理 |
|---|---|
| `app.js`、`index.html` | 自动递增 VERSION |
| `manifest.json`、任意图标 | 自动递增 VERSION（缓存清单要重新预缓存） |
| `docs/sw.js` 自己 | 不用换（SW 文件本身不走缓存） |

输出长这样：

```
[2] 检查缓存版本
  ✓ 缓存版本 xzb-v4 → xzb-v5
      触发原因：docs/icon-512.png、docs/manifest.json
```

### 坑 2：git 必须走对的代理

这台机器有两层代理：
- 环境变量代理 `127.0.0.1:51346` → 只能访问白名单，**GitHub 会被挡**（`CONNECT tunnel failed 502`）
- 系统代理 `127.0.0.1:7877` → **能通 GitHub**

直连也不行（超时），因为 `github.com` 的 DNS 被污染到教育网地址。

脚本会按 `git config` → Windows 注册表 → 环境变量的顺序找可用代理，自动配好。

### 坑 3：GitHub Pages 的 CDN 缓存

推送成功后立刻 curl，拿到的可能是**旧副本**，误以为同步失败（或者反过来，误以为同步成功）。

脚本的做法：给每个请求加时间戳和 `no-cache` 头绕开 CDN，**直接比对线上 `sw.js` 里的 `VERSION` 是否等于本地**。只有一致才报「同步完成」。

实际跑出来是这样的：

```
[6] 等 Pages 构建
  第 1 次检查… 线上还是 xzb-v2，本地是 xzb-v3
  第 2 次检查… 线上还是 xzb-v2，本地是 xzb-v3
  第 3 次检查… 线上还是 xzb-v2，本地是 xzb-v3
  第 4 次检查… 线上还是 xzb-v2，本地是 xzb-v3
  第 5 次检查… 版本一致（xzb-v3）
```

## 手机上没更新怎么办

**先确认线上真的更新了**：

```bash
node sync.js --check
```

看到 `✓ 缓存版本 xzb-v4（与本地一致）` 就说明服务端没问题，问题在手机端缓存。

**手机端处理顺序：**

1. **从桌面图标完全退出 App**（不是切后台，要划掉），再打开
2. 还是旧的：Safari 打开网址 → 长按刷新按钮 → 选「重新加载不使用缓存」
3. 还不行：删掉桌面图标，Safari 里清一次此网站数据，重新「添加到主屏幕」

> 第 3 步会清掉账本数据。**先导出 CSV 备份！**

## 注意

- `sync.js` 和 `sync.bat` 本身不需要包含在同步里，但它们也在仓库里（无所谓，不影响 Pages）
- 只发布 `docs/` 目录，改 `XiaoZhangBen/`（Swift 工程）或 `pwa/` 不会影响线上
- 如果改了 `pwa/` 想让线上生效，得手动同步到 `docs/`：

```bash
cp pwa/index.html pwa/app.js pwa/sw.js pwa/manifest.json docs/
```

## 环境要求

- Node.js（这台机器已有 v22）
- git（已配置好代理）
- curl（Windows 10+ 自带）

---

## 如果你换了代理端口

脚本会优先用 `git config --global http.proxy` 的值。代理软件换了端口，改一下就行：

```bash
git config --global http.proxy  http://127.0.0.1:新端口
git config --global https.proxy http://127.0.0.1:新端口
```

脚本会自动读到新值，不用改代码。