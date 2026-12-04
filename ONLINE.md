# 线上地址

**https://1zhushiping.github.io/xiaozhangben/**

已在 iPhone 上验证可用。Safari 打开后「分享 → 添加到主屏幕」即可。

## 部署状态

| 项 | 状态 |
|---|---|
| 仓库 | https://github.com/1zhushiping/xiaozhangben （Public） |
| Pages 源 | `main` 分支 / `docs` 目录 |
| 构建 | ✅ built |
| 首页 | 200 `text/html; charset=utf-8` |
| app.js | 200 `application/javascript` |
| sw.js | 200 `application/javascript`（MIME 正确，SW 才能注册） |
| manifest.json | 200 `application/json` |
| 图标 192 / 512 | 200 `image/png` |
| 内容校验 | 与本地字节级一致 |
| iOS 元标签 | 6 项全齐 |

## 这台机器的网络坑（重要）

**git 必须走系统代理，否则必然失败。**

诊断过程：
- 环境变量代理 `127.0.0.1:51346` → GitHub 返回 `CONNECT tunnel failed, 502`
- 系统代理 `127.0.0.1:7877` → 正常，1.28 秒 200
- 直连 → 10 秒超时
- DNS 被污染：`github.com` 解析到 `202.114.200.251`（教育网地址，不是真实 IP）

已永久写入全局配置：

```bash
git config --global http.proxy  http://127.0.0.1:7877
git config --global https.proxy http://127.0.0.1:7877
```

**如果哪天代理软件换了端口，记得同步改这里，否则推送会失败。**

## 以后怎么更新

```bash
git add -A
git commit -m "改了什么"
git push
```

等 1~2 分钟自动生效。

⚠️ **改了 `docs/app.js` 必须同时改 `docs/sw.js` 里的 `VERSION`**（`xzb-v1` → `xzb-v2`），否则手机上会一直读缓存的旧代码。这是 PWA 最常见的「改了没生效」原因。

## 数据存在哪

- **存在自己手机的 Safari localStorage 里**，key 名 `xiaozhangben.paper.v1`
- 不上传、不联网、无账号
- **清理 Safari 数据会清空**，务必定期用 App 里「导出 CSV」备份
- 换设备不共享数据，需要 CSV 导入

## 验证过的功能

导入示例数据后确认：
- 16 条记录写入成功
- 预算 ¥3,500 正确
- 环形图渲染、分类排行 5 项
- 页面切换正常