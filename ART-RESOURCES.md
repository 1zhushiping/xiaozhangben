# GitHub 上能给这个 App 用的美术资源

2026-12-05 调研，许可证逐个核实过

---

## 已采用：Lucide 图标库

**结果**：全部 emoji 图标已换成 Lucide 线性图标，v12 上线。

| 项 | 值 |
|---|---|
| 仓库 | lucide-icons/lucide |
| Star | 26,296 |
| 许可证 | **ISC + MIT 双许可**（GitHub 标 NOASSERTION 是因为一个仓库里两种许可，实际都能商用） |
| 图标数 | 2,506 个 |
| 更新 | 2026-12-05（当天还在提交） |

### 为什么换掉 emoji

emoji 是「看起来廉价」的头号原因，不是审美问题，是技术问题：

| 平台 | 🍜 长什么样 |
|---|---|
| iPhone | 苹果风格，扁平彩色 |
| Android | Google 风格，形状不同 |
| Windows | Segoe UI Emoji，完全不同 |
| 部分安卓 | 可能显示成黑白方块 |

而且 emoji 的**视觉重量不统一**——🍜 很满，📌 很细，🛏 很浅。放一排立刻显得业余。

### 实际用法

内联 SVG，不加载外部文件（PWA 离线也能用）：

```javascript
var CAT_ICON_SVG = {
  e1: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/>...',
  ...
};

function catIcon(catId){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" '
       + 'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'
       + CAT_ICON_SVG[catId] + '</svg>';
}
```

**关键设计**：`stroke="currentColor"` 让图标颜色跟随父元素文字色，所以「清空数据」的图标能自动变红，AI 的能变蓝，不用为每个场景准备一套图。

### 用的图标对照

| 分类 | Lucide 图标 |
|---|---|
| 餐饮 | utensils |
| 交通 | train-front |
| 购物 | shopping-bag |
| 娱乐 | film |
| 居住 | house |
| 医疗 | pill |
| 学习 | book-open |
| 人情 | gift |
| 通讯 | signal |
| 其他 | circle-dot |
| 工资 | wallet |
| 兼职 | briefcase |
| 理财 | trending-up |
| 红包 | mail |
| 退款 | repeat |
| 转账 | arrow-left-right |
| 信用卡 | credit-card |
| 借贷 | hand-coins |

---

## 其他可用的资源（按对本项目的价值排序）

### 1. Heroicons ★23,932 · MIT

**tailwindlabs/heroicons**

Tailwind 官方出品。两套风格：Outline（线性）+ Solid（填充）。

**适合做什么**：如果想让图标更「实」一点，可以用它的 Solid 版做选中态，Outline 做默认态。

我们暂时不用，因为 Lucide 已经够用。

### 2. Tabler Icons ★22,942 · MIT

**tabler/tabler-icons**

5,000+ 图标，比 Lucide 更全。有「filled」版本。

**适合做什么**：如果 Lucide 里找不到某个特定图标（比如「奶茶」「火锅」这种中式场景），Tabler 里更可能找到。

### 3. Iconoir ★4,725 · MIT

**iconoir-icons/iconoir**

风格更圆润，1,500+ 图标。

**特点**：它的圆角处理比 Lucide 柔和，和我们的「纸质手感」调性可能更配。

### 4. PaperCSS ★4,195 · ISC

**papercss/papercss**

**这个是专门做纸质风格的 CSS 框架**。手绘边框、纸质纹理、手写感按钮。

**适合做什么**：我们现在的纸质感是靠 CSS 自己调的（噪点纹理 + 米黄底 + 胶带贴纸）。PaperCSS 有更多现成的手绘元素，比如：
- 不规则的手绘边框
- 纸质折角效果
- 手绘箭头
- 便签纸样式

**要小心**：PaperCSS 整体风格很「幼稚」，全盘套用会显得不专业。**只挑几个元素用**才对。

### 5. Rough.js ★21,569 · MIT

**rough-stuff/rough**

手绘风格图形库（Canvas + SVG）。能把任何图形渲染成「手画的」样子。

**适合做什么**：如果想让环形图、趋势图变成「手绘」风格，用它一行代码就能实现。

```javascript
rough.canvas(canvas).circle(80, 80, 70, { roughness: 1.5 });
```

**风险**：手绘图表会让数据显得不精确。**记账 App 不适合**，数字必须清晰。所以不建议用。

### 6. OpenMoji ★4,599 · **CC-BY-SA-4.0**

**hfg-gmuend/openmoji**

开源 emoji 集，4,000+ 个，风格统一。

**⚠️ 许可证注意**：CC-BY-SA 要求**署名 + 相同方式共享**。用在 App 里需要在某处标注来源，而且衍生作品也要 CC-BY-SA。**比 MIT 麻烦**，不建议。

### 7. Twemoji ★1,946 · MIT

**jdecked/twemoji**（原 Twitter Emoji）

Twitter 的 emoji 集，风格统一。**MIT 许可，可以自由用。**

**适合做什么**：如果一定要用 emoji（比如「火锅」这种图标库没有的），用 Twemoji 的 SVG 版比系统 emoji 好，因为跨平台渲染一致。

### 8. Material Design Icons ★54,428 · Apache-2.0

**google/material-design-icons**

Google 官方，数量最多（10,000+）。

**问题**：Material 风格太「安卓」，和我们现在的米黄纸质调性不搭。

---

## 装饰性资源（非图标）

### 纸张纹理

我们现在用的是**内联 SVG 噪点**（`feTurbulence`），不占请求、离线可用：

```css
.phone:before{
  background-image: url("data:image/svg+xml,...feTurbulence...");
  mix-blend-mode: multiply;
  opacity: .42;
}
```

这已经够了，不用找外部纹理图。

### 如果想加更多手账元素

PaperCSS 里有几个可以直接借鉴的（**只看 CSS 实现，不用它的 HTML 结构**）：

| 元素 | 用途 |
|---|---|
| 手绘边框 | 分类卡片可以用不规则边框 |
| 折角 | 卡片右上角折一下 |
| 便签 | 「本月小结」可以做成便签纸 |
| 胶带 | 已经有（`.tape` 那个渐变块） |

---

## 许可一览（可直接使用的）

| 资源 | 许可 | 需署名 | 可商用 | 可改 |
|---|---|---|---|---|
| Lucide | ISC + MIT | 建议 | ✅ | ✅ |
| Heroicons | MIT | 建议 | ✅ | ✅ |
| Tabler | MIT | 建议 | ✅ | ✅ |
| Iconoir | MIT | 建议 | ✅ | ✅ |
| PaperCSS | ISC | 建议 | ✅ | ✅ |
| Rough.js | MIT | 建议 | ✅ | ✅ |
| Twemoji | MIT | 建议 | ✅ | ✅ |
| Material Icons | Apache-2.0 | 建议 | ✅ | ✅ |
| **OpenMoji** | **CC-BY-SA** | **必须** | ✅ | ✅ 但衍生要同协议 |

**「建议署名」的意思**：MIT/ISC 法律上要求在分发时保留版权声明。我们在 README 里加一行就够了，不需要在 App 界面里显示。

---

## 下一步的美工建议

图标换完了，剩下的「不够精致」主要在**排版参数**：

### 实测的问题

| 指标 | 现在 | 健康值 |
|---|---|---|
| 字号种类 | **11 种** | 5~7 种 |
| 圆角种类 | **11 种** | 3~4 种 |

字号有 `41/21/19/16.5/16/15/14.5/13/12/11.5/10.5`，有几对只差 0.5px，肉眼分不出，但会让整体显得「密不透风」。

### 还有一处具体的排版问题

顶部金额：

```
¥ 526 . 50
   ↑41px  ↑约24px
```

`.50` 明显小一号，看起来像「两个数字拼在一起」而不是「一个金额」。它在第一屏最显眼的位置，影响最大。

**正确做法**：小数用同字号的 60%，但**基线对齐**（`align-items: baseline`），颜色稍淡。

---

## 建议的下一步

按性价比排：

1. **收敛字号到 6 级**（40/22/17/15/13/11）—— 半小时，视觉立刻清爽
2. **收敛圆角到 4 种**（24 卡片 / 14 控件 / 8 小标签 / 全圆）—— 半小时
3. **修顶部金额的基线对齐** —— 10 分钟，但影响最大

这三件做完，「不够精致」的感觉应该能消掉大半。要我一起做吗？