#!/usr/bin/env node
/**
 * 小账本 · 一键同步到手机
 *
 * 做三件事：
 *   1. 检查要同步的文件
 *   2. app.js 改了但 sw.js 的 VERSION 没改 → 自动把版本号加一（否则手机读到旧缓存）
 *   3. commit + push，等 Pages 构建完成并验证线上
 *
 * 用法：
 *   node sync.js              同步并推送
 *   node sync.js -m "说明"    自定义提交信息
 *   node sync.js --dry        只看会做什么，不真推
 *   node sync.js --keep       不改动 VERSION
 *   node sync.js --check      只检查线上状态，不推送
 */

'use strict';

const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT = __dirname;
const DOCS = path.join(ROOT, 'docs');
const APP_JS = path.join(DOCS, 'app.js');
const SW_JS = path.join(DOCS, 'sw.js');

const REPO = 'xiaozhangben';
const OWNER = '1zhushiping';
const SITE = `https://${OWNER}.github.io/${REPO}/`;

/* ---------- 终端颜色 ---------- */
const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const C = {
  reset: useColor ? '\x1b[0m' : '',
  dim:   useColor ? '\x1b[2m' : '',
  red:   useColor ? '\x1b[31m' : '',
  green: useColor ? '\x1b[32m' : '',
  yellow:useColor ? '\x1b[33m' : '',
  blue:  useColor ? '\x1b[36m' : '',
  bold:  useColor ? '\x1b[1m' : '',
};
const say  = (s = '') => console.log(s);
const ok   = (s) => console.log(C.green + '  ✓ ' + C.reset + s);
const warn = (s) => console.log(C.yellow + '  ! ' + C.reset + s);
const bad  = (s) => console.log(C.red + '  ✗ ' + C.reset + s);
const step = (n, s) => console.log('\n' + C.bold + C.blue + `[${n}] ` + C.reset + C.bold + s + C.reset);

/* ---------- 参数 ---------- */
const argv = process.argv.slice(2);
let commitMsg = '';
let dry = false;
let keepVersion = false;
let checkOnly = false;

for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '-m' || a === '--message') { commitMsg = argv[++i] || ''; }
  else if (a === '--dry') dry = true;
  else if (a === '--keep') keepVersion = true;
  else if (a === '--check') checkOnly = true;
  else if (a === '-h' || a === '--help') {
    say('用法：node sync.js [-m "提交说明"] [--dry] [--keep] [--check]');
    process.exit(0);
  }
}

/* ---------- git 工具 ---------- */
function git(args, opts = {}) {
  const r = spawnSync('git', args, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: opts.quiet ? 'pipe' : 'inherit',
    env: process.env,
  });
  if (opts.throwOnError && r.status !== 0) {
    throw new Error(`git ${args.join(' ')} 失败（exit ${r.status}）`);
  }
  return r;
}
function gitOut(args) {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  // 注意：不能 trim() 整段，porcelain 输出的状态码前可能有空格，
  // trim 会把行首空格吃掉，导致后续切片错位。
  return (r.stdout || '').replace(/\s+$/, '');
}

/* ---------- 找系统代理（这台机器的关键问题） ---------- */
function detectProxy() {
  // 1) git 已配置的代理优先
  const g = gitOut(['config', '--global', '--get', 'http.proxy']);
  if (g && /^https?:\/\//.test(g)) return { url: g, from: 'git config' };

  // 2) Windows 注册表的系统代理
  if (os.platform() === 'win32') {
    try {
      const out = execSync(
        'reg query "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings" /v ProxyServer',
        { encoding: 'utf8', stdio: 'pipe' }
      );
      const m = out.match(/ProxyServer\s+REG_SZ\s+(.+)/);
      if (m) {
        let v = m[1].trim();
        if (!/^[a-z]+:\/\//i.test(v)) v = 'http://' + v;
        return { url: v, from: 'Windows 系统代理' };
      }
    } catch (_) { /* 忽略，往下走 */ }
  }

  // 3) 环境变量
  const env = process.env.https_proxy || process.env.HTTPS_PROXY ||
              process.env.http_proxy || process.env.HTTP_PROXY;
  if (env && !/127\.0\.0\.1:51346/.test(env)) {
    return { url: env, from: '环境变量' };
  }

  return null;
}

/* ---------- 检查线上是否可用 ---------- */
function probe(url, proxyUrl, bustCache = false) {
  // Windows 下 /dev/null 不可用，curl 会报 "client returned ERROR on write"
  const nullDev = os.platform() === 'win32' ? 'NUL' : '/dev/null';
  const args = [
    '-sS',
    '-o', nullDev,
    '-w', '%{http_code}',
    '--max-time', '25',
    '-L',
  ];
  if (proxyUrl) {
    args.push('-x', proxyUrl);
  }
  if (bustCache) {
    // GitHub Pages 有 CDN 缓存，命中缓存时会拿到旧内容，误判为「已同步」。
    // 加时间戳 + no-cache 头绕过去。
    args.push('-H', 'Cache-Control: no-cache');
    args.push('-H', 'Pragma: no-cache');
    url += (url.includes('?') ? '&' : '?') + '_t=' + Date.now();
  }

  const r = spawnSync('curl', args.concat([url]), {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 30000,
  });

  const code = parseInt((r.stdout || '').trim(), 10);
  if (!isNaN(code) && code > 0) return { code, ok: true };

  const err = (r.stderr || '').toString().trim().slice(0, 140);
  return { code: 0, ok: false, err };
}

/* ---------- 取线上文件内容（防缓存） ---------- */
function fetchText(url, proxyUrl) {
  const args = ['-sS', '--max-time', '25', '-L'];
  if (proxyUrl) args.push('-x', proxyUrl);
  args.push('-H', 'Cache-Control: no-cache');
  args.push('-H', 'Pragma: no-cache');
  const busted = url + (url.includes('?') ? '&' : '?') + '_t=' + Date.now();
  const r = spawnSync('curl', args.concat([busted]), {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 30000,
  });
  return r.status === 0 ? (r.stdout || '') : null;
}

/* ---------- 主流程 ---------- */
async function main() {
  say('');
  say(C.bold + '  ================================================' + C.reset);
  say(C.bold + '    小账本 · 同步到手机' + C.reset);
  say(C.bold + '  ================================================' + C.reset);

  /* --- 检查项目结构 --- */
  step(1, '检查项目');
  if (!fs.existsSync(DOCS)) {
    bad('找不到 docs 目录，这个脚本要放在项目根目录');
    process.exit(1);
  }
  const required = [
    'index.html',
    'app.js',
    'sw.js',
    'manifest.json',
    'apple-touch-icon.png',
    'icon-192.png',
    'icon-512.png',
    'icon-192-maskable.png',
    'icon-512-maskable.png',
  ];
  const missing = required.filter(f => !fs.existsSync(path.join(DOCS, f)));
  if (missing.length) {
    bad('docs 里缺文件：' + missing.join(', '));
    process.exit(1);
  }
  ok(`docs 里 ${required.length} 个文件齐全`);

  /* --- 代理 --- */
  const proxy = detectProxy();
  if (proxy) {
    ok(`代理：${proxy.url}（来源：${proxy.from}）`);
  } else {
    warn('没找到可用代理。如果推送失败，检查你的代理软件是否在运行');
  }

  /* --- VERSION 自动递增 --- */
  step(2, '检查缓存版本');
  if (keepVersion) {
    warn('--keep 已指定，跳过版本检查');
  } else {
    const swContent = fs.readFileSync(SW_JS, 'utf8');
    const m = swContent.match(/const VERSION = ['"]([^'"]+)['"]/);

    // 哪些改动会导致手机缓存失效？
    //  - app.js / index.html / CSS 变了：用户界面会变，必须换缓存版本
    //  - 图标、manifest 变了：CORE 清单需要重新预缓存
    // 注意：sw.js 自己改了不用管（SW 文件本身不走缓存）
    const CACHE_AFFECTING = [
      'docs/app.js',
      'docs/index.html',
      'docs/manifest.json',
      'docs/icon-192.png',
      'docs/icon-512.png',
      'docs/apple-touch-icon.png',
      'docs/icon-192-maskable.png',
      'docs/icon-512-maskable.png',
    ];
    const changedFiles = gitOut(['status', '--porcelain'])
      .split('\n')
      .filter(Boolean)
      .map(l => l.slice(3).trim())
      .filter(f => f && !f.includes(' -> '));

    const hits = changedFiles.filter(f => CACHE_AFFECTING.includes(f));

    if (!m) {
      warn('sw.js 里没找到 VERSION 常量，跳过自动递增');
    } else if (hits.length) {
      const oldVer = m[1];
      const vm = oldVer.match(/^(.*?)(\d+)$/);
      const newVer = vm ? vm[1] + (parseInt(vm[2], 10) + 1) : oldVer + '-1';
      fs.writeFileSync(SW_JS, swContent.replace(m[0], `const VERSION = '${newVer}'`), 'utf8');
      ok(`缓存版本 ${oldVer} → ${newVer}`);
      say(C.dim + '      触发原因：' + hits.join('、') + C.reset);
    } else {
      ok(`无需换版本（缓存相关文件都没变），保持 ${m[1]}`);
    }
  }

  /* --- 改动清单 --- */
  step(3, '改动清单');
  const status = gitOut(['status', '--porcelain']);
  if (!status) {
    say(C.dim + '  没有文件改动' + C.reset);
    if (!checkOnly) {
      say('  去看看线上是不是正常的：' + C.blue + SITE + C.reset);
    }
  } else {
    status.split('\n').filter(Boolean).slice(0, 25).forEach(line => {
      // porcelain 格式："XY path"，XY 是两位状态，第 3 位是空格
      // 例如 " M docs/app.js"（工作区改动）、"M  docs/app.js"（已暂存）
      const xy = line.slice(0, 2);
      const file = line.slice(3);
      const x = xy[0];  // 暂存区状态
      const y = xy[1];  // 工作区状态

      let label;
      if (xy === '??') label = '+ 新文件';
      else if (x === 'A' || y === 'A') label = 'A 新增';
      else if (x === 'D' || y === 'D') label = 'D 删除';
      else if (x === 'R' || y === 'R') label = 'R 重命名';
      else if (x === 'M' || y === 'M') label = 'M 修改';
      else label = xy + ' 变更';

      say(`  ${label.padEnd(12)} ${file}`);
    });
    const total = status.split('\n').filter(Boolean).length;
    if (total > 25) say(C.dim + `  …还有 ${total - 25} 个` + C.reset);
  }

  if (checkOnly) {
    step(4, '线上状态');
    const localVer = (fs.readFileSync(SW_JS, 'utf8').match(/const VERSION = ['"]([^'"]+)['"]/) || [])[1] || '';
    const r = probe(SITE, proxy && proxy.url, true);
    if (r.code === 200) ok(`线上可访问（200）`);
    else bad(`线上异常（${r.code}）${r.err ? '：' + r.err : ''}`);

    const txt = fetchText(SITE + 'sw.js', proxy && proxy.url);
    const remoteVer = txt ? (txt.match(/const VERSION = ['"]([^'"]+)['"]/) || [])[1] || '' : '';
    if (remoteVer === localVer) {
      ok(`缓存版本 ${localVer}（与本地一致）`);
    } else {
      bad(`缓存版本：线上 ${remoteVer || '未知'} / 本地 ${localVer}`);
      say(C.dim + '    线上比本地旧，重新跑一次 node sync.js 推送' + C.reset);
    }

    say('');
    say('  ' + SITE);
    say('');
    process.exit(remoteVer === localVer && r.code === 200 ? 0 : 1);
  }

  if (!status) {
    // 没有改动，直接检查线上
    step(4, '线上状态');
    const r = probe(SITE, proxy && proxy.url);
    if (r.code === 200) ok(`线上正常（200）`);
    else bad(`线上异常（${r.code}）`);
    say('');
    process.exit(r.code === 200 ? 0 : 1);
  }

  /* --- 提交与推送 --- */
  step(4, '提交');
  const msg = commitMsg || `更新 ${new Date().toLocaleString('zh-CN', { hour12: false })}`;
  if (dry) {
    warn(`--dry：将提交「${msg}」，但不真正执行`);
    say('');
    process.exit(0);
  }

  git(['add', '-A'], { throwOnError: true });
  const commit = git(['commit', '-m', msg], { quiet: true });
  if (commit.status !== 0) {
    const out = (commit.stdout || '') + (commit.stderr || '');
    if (/nothing to commit/i.test(out)) {
      ok('没有新内容可提交');
    } else {
      bad('提交失败：' + out.trim().split('\n').slice(-3).join(' '));
      process.exit(1);
    }
  } else {
    ok('已提交');
  }

  step(5, '推送');
  if (proxy && !gitOut(['config', '--global', '--get', 'http.proxy'])) {
    git(['config', '--global', 'http.proxy', proxy.url]);
    git(['config', '--global', 'https.proxy', proxy.url]);
  }
  const push = git(['push', 'origin', 'main'], { quiet: true });
  if (push.status !== 0) {
    bad('推送失败');
    const out = (push.stdout || '') + (push.stderr || '');
    say(C.dim + out.trim().split('\n').slice(-6).join('\n') + C.reset);
    say('');
    say('  常见原因：');
    say('    · 代理没开（' + (proxy ? proxy.url : '未检测到') + '）');
    say('    · 凭据过期，重新 git push 一次并登录');
    say('');
    process.exit(1);
  }
  ok('已推送到 GitHub');

  /* --- 等构建 --- */
  step(6, '等 Pages 构建');
  const localVer = (fs.readFileSync(SW_JS, 'utf8').match(/const VERSION = ['"]([^'"]+)['"]/) || [])[1] || '';
  let built = false;
  for (let i = 1; i <= 10; i++) {
    await sleep(6000);
    process.stdout.write(C.dim + `  第 ${i} 次检查… ` + C.reset);
    const txt = fetchText(SITE + 'sw.js', proxy && proxy.url);
    if (txt === null) {
      say(C.dim + '拿不到内容' + C.reset);
      continue;
    }
    const remoteVer = (txt.match(/const VERSION = ['"]([^'"]+)['"]/) || [])[1] || '';
    if (remoteVer === localVer) {
      say(C.green + `版本一致（${remoteVer}）` + C.reset);
      built = true;
      break;
    }
    say(C.dim + `线上还是 ${remoteVer || '旧内容'}，本地是 ${localVer}` + C.reset);
  }

  /* --- 最终验证 --- */
  step(7, '验证线上');
  const targets = [
    ['首页', SITE],
    ['app.js', SITE + 'app.js'],
    ['sw.js', SITE + 'sw.js'],
    ['manifest', SITE + 'manifest.json'],
    ['图标', SITE + 'icon-192.png'],
  ];
  let allOk = true;
  for (const [name, url] of targets) {
    const r = probe(url, proxy && proxy.url, true);
    if (r.code === 200) ok(`${name.padEnd(10)} 200`);
    else { bad(`${name.padEnd(10)} ${r.code}`); allOk = false; }
  }

  // 内容级校验：线上版本号必须和本地一致，否则手机还会读旧缓存
  if (built) ok(`缓存版本  ${localVer}（与本地一致）`);
  else {
    bad(`缓存版本  线上未更新到 ${localVer}`);
    allOk = false;
  }

  say('');
  say(C.bold + '  ================================================' + C.reset);
  if (allOk) {
    say(C.bold + C.green + '    同步完成' + C.reset);
  } else if (built) {
    say(C.bold + C.yellow + '    已推送，但部分资源未就绪' + C.reset);
    say('    再等 1~2 分钟，或运行：node sync.js --check');
  } else {
    say(C.bold + C.yellow + '    已推送，Pages 还在构建' + C.reset);
    say('    通常再过 1~2 分钟就好，用 node sync.js --check 复查');
  }
  say(C.bold + '  ================================================' + C.reset);
  say('');
  say('  手机地址：' + C.blue + C.bold + SITE + C.reset);
  if (built) {
    say(C.dim + '  手机上如果还是旧界面：从桌面图标完全退出 App 再打开' + C.reset);
    say(C.dim + '  （Service Worker 会检查到新版本并替换）' + C.reset);
  }
  say('');
}

function sleep(ms) {
  return new Promise(res => setTimeout(res, ms));
}

main().catch(e => {
  console.log('');
  bad(e.message);
  console.log('');
  process.exit(1);
});