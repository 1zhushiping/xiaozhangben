//
//  Theme.swift
//  小账本 —— 暖调手账纸感主题
//
//  设计定稿：米黄纸底 + 薄荷青主色 + 和纸胶带 + 虚线分隔
//

import SwiftUI

public enum Theme {

    // MARK: 色板

    /// 纸底
    public static let paper = Color(hex: 0xF7F0E1)
    /// 卡片纸（比纸底稍亮）
    public static let card = Color(hex: 0xFFFDF8)
    /// 更浅的纸张，用于渐变高光
    public static let paperLight = Color(hex: 0xFBF6EA)
    public static let paperDeep = Color(hex: 0xF2E9D6)

    /// 正文墨色
    public static let ink = Color(hex: 0x3C332B)
    /// 次级文字
    public static let ink2 = Color(hex: 0x9A8C7B)
    /// 三级文字 / 占位
    public static let ink3 = Color(hex: 0xC3B6A3)

    /// 主色：薄荷青
    public static let mint = Color(hex: 0x2BC48A)
    public static let mintDeep = Color(hex: 0x1FA874)
    public static let mintLight = Color(hex: 0xE5F7EF)

    /// 辅助色
    public static let amber = Color(hex: 0xE0A340)
    public static let rose = Color(hex: 0xD9745F)
    public static let danger = Color(hex: 0xD9534F)

    /// 虚线分隔
    public static let dash = Color(hex: 0x3C332B).opacity(0.13)
    /// 实线分隔
    public static let hairline = Color(hex: 0x3C332B).opacity(0.075)
    /// 进度条底槽
    public static let track = Color(hex: 0xF0E8D8)

    /// 分类配色（按分类在列表中的序号取模）
    public static let palette: [Color] = [
        Color(hex: 0x2BC48A),
        Color(hex: 0xE0A340),
        Color(hex: 0xD9745F),
        Color(hex: 0x7FA8D9),
        Color(hex: 0xA78BD6),
        Color(hex: 0x8FBF6A),
        Color(hex: 0xE29BB0),
        Color(hex: 0xC9A227),
        Color(hex: 0x6FBFC4),
        Color(hex: 0xB08B6A)
    ]

    public static func categoryColor(index: Int) -> Color {
        palette[max(0, index) % palette.count]
    }

    // MARK: 圆角与阴影

    public static let cardRadius: CGFloat = 16
    public static let chipRadius: CGFloat = 10

    // MARK: 字体

    /// 金额大字：等宽数字，避免跳动
    public static func amountFont(_ size: CGFloat) -> Font {
        .system(size: size, weight: .semibold, design: .rounded)
            .monospacedDigit()
    }

    /// 数字（表格用）
    public static func numberFont(_ size: CGFloat, weight: Font.Weight = .semibold) -> Font {
        .system(size: size, weight: weight).monospacedDigit()
    }
}

// MARK: - 纸纹背景

/// 手账纸感背景：底色渐变 + 纤维噪点
public struct PaperBackground: View {
    public init() {}

    public var body: some View {
        ZStack {
            LinearGradient(
                colors: [Theme.paperLight, Theme.paper, Theme.paperDeep],
                startPoint: .top,
                endPoint: .bottom
            )
            // 极轻的纤维噪点，靠 Canvas 画随机短线，比贴图轻
            FiberTexture()
                .opacity(0.5)
                .blendMode(.multiply)
        }
        .ignoresSafeArea()
    }
}

/// 用 Canvas 生成的纸纤维纹理
private struct FiberTexture: View {
    var body: some View {
        Canvas { context, size in
            // 固定种子，保证每次重绘纹理一致
            var generator = SeededGenerator(seed: 0xA1B2C3)
            let count = Int(size.width * size.height / 2600)
            for _ in 0..<count {
                let x = Double.random(in: 0...size.width, using: &generator)
                let y = Double.random(in: 0...size.height, using: &generator)
                let length = Double.random(in: 1.5...5.0, using: &generator)
                let angle = Double.random(in: -0.35...0.35, using: &generator)
                var path = Path()
                path.move(to: CGPoint(x: x, y: y))
                path.addLine(to: CGPoint(x: x + cos(angle) * length,
                                         y: y + sin(angle) * length))
                context.stroke(
                    path,
                    with: .color(Theme.ink3.opacity(0.16)),
                    lineWidth: 0.6
                )
            }
        }
        .allowsHitTesting(false)
    }
}

/// 可复现的伪随机数发生器，保证纹理稳定
struct SeededGenerator: RandomNumberGenerator {
    private var state: UInt64
    init(seed: UInt64) { state = seed == 0 ? 0x9E3779B97F4A7C15 : seed }

    mutating func next() -> UInt64 {
        state ^= state << 13
        state ^= state >> 7
        state ^= state << 17
        return state
    }
}

// MARK: - 纸张卡片

public struct PaperCard<Content: View>: View {
    var padding: CGFloat
    @ViewBuilder var content: () -> Content

    public init(padding: CGFloat = 16, @ViewBuilder content: @escaping () -> Content) {
        self.padding = padding
        self.content = content
    }

    public var body: some View {
        content()
            .padding(padding)
            .background(
                RoundedRectangle(cornerRadius: Theme.cardRadius, style: .continuous)
                    .fill(Theme.card)
                    .overlay(
                        RoundedRectangle(cornerRadius: Theme.cardRadius, style: .continuous)
                            .strokeBorder(Color.white.opacity(0.9), lineWidth: 0.8)
                    )
                    .shadow(color: Color(hex: 0x78644B).opacity(0.055), radius: 3, y: 2)
                    .shadow(color: Color(hex: 0x78644B).opacity(0.18), radius: 22, y: 10)
            )
    }
}

// MARK: - 和纸胶带

/// 卡片顶部那截半透明胶带装饰
public struct WashiTape: View {
    var width: CGFloat = 74
    var height: CGFloat = 18
    var angle: Double = 1.8

    public init(width: CGFloat = 74, height: CGFloat = 18, angle: Double = 1.8) {
        self.width = width
        self.height = height
        self.angle = angle
    }

    public var body: some View {
        Rectangle()
            .fill(
                LinearGradient(
                    colors: [Theme.mint.opacity(0.26), Theme.mint.opacity(0.17)],
                    startPoint: .leading,
                    endPoint: .trailing
                )
            )
            // 竖向细条纹模拟和纸纹理
            .overlay(
                HStack(spacing: 6) {
                    ForEach(0..<12, id: \.self) { _ in
                        Rectangle()
                            .fill(Color.white.opacity(0.5))
                            .frame(width: 1)
                    }
                }
            )
            .frame(width: width, height: height)
            .rotationEffect(.degrees(angle))
            // 两端渐隐，像撕下来的胶带
            .mask(
                LinearGradient(
                    stops: [
                        .init(color: .clear, location: 0),
                        .init(color: .black, location: 0.04),
                        .init(color: .black, location: 0.96),
                        .init(color: .clear, location: 1)
                    ],
                    startPoint: .leading,
                    endPoint: .trailing
                )
            )
            .allowsHitTesting(false)
    }
}

// MARK: - 虚线分隔

public struct DashedDivider: View {
    var color: Color = Theme.dash
    var dash: [CGFloat] = [3, 3]

    public init(color: Color = Theme.dash, dash: [CGFloat] = [3, 3]) {
        self.color = color
        self.dash = dash
    }

    public var body: some View {
        Rectangle()
            .fill(Color.clear)
            .frame(height: 1)
            .overlay(
                Line()
                    .stroke(color, style: StrokeStyle(lineWidth: 1, dash: dash))
            )
    }
}

private struct Line: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: 0, y: rect.midY))
        path.addLine(to: CGPoint(x: rect.width, y: rect.midY))
        return path
    }
}

// MARK: - 预算进度条

public struct BudgetBar: View {
    /// 0...1
    public var progress: Double
    /// 超 90% 变暖黄
    public var warn: Bool
    /// 条高，默认 6pt，小组件里用 4pt
    public var height: CGFloat

    public init(progress: Double, warn: Bool = false, height: CGFloat = 6) {
        self.progress = progress
        self.warn = warn
        self.height = height
    }

    public var body: some View {
        GeometryReader { geo in
            ZStack(alignment: .leading) {
                Capsule().fill(Theme.track)
                Capsule()
                    .fill(
                        warn
                        ? LinearGradient(colors: [Color(hex: 0xF0C05A), Theme.amber],
                                         startPoint: .leading, endPoint: .trailing)
                        : LinearGradient(colors: [Color(hex: 0x63D9AC), Theme.mint],
                                         startPoint: .leading, endPoint: .trailing)
                    )
                    .frame(width: max(0, min(1, progress)) * geo.size.width)
                    .animation(.easeOut(duration: 0.5), value: progress)
            }
        }
        .frame(height: height)
    }
}

// MARK: - Color 十六进制

extension Color {
    /// 0xF7F0E1 → Color
    public init(hex: UInt32) {
        let r = Double((hex >> 16) & 0xFF) / 255
        let g = Double((hex >> 8) & 0xFF) / 255
        let b = Double(hex & 0xFF) / 255
        self.init(.sRGB, red: r, green: g, blue: b, opacity: 1)
    }

    public init(hex: UInt32, opacity: Double) {
        let r = Double((hex >> 16) & 0xFF) / 255
        let g = Double((hex >> 8) & 0xFF) / 255
        let b = Double(hex & 0xFF) / 255
        self.init(.sRGB, red: r, green: g, blue: b, opacity: opacity)
    }
}