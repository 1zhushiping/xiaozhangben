//
//  XiaoZhangBenWidget.swift
//  小账本 —— 桌面小组件（WidgetKit）
//
//  三种尺寸：
//  - systemSmall  ：今日花费 + 本月预算条
//  - systemMedium ：左侧今日花费，右侧最近 3 笔
//  - systemLarge  ：今日花费 + 本月支出 + 最近 3 笔
//
//  数据来源与主 App 完全一致：SwiftData 容器放在 App Group 共享目录，
//  分类与预算读 App Group 的 UserDefaults。
//

import WidgetKit
import SwiftUI
import SwiftData

// MARK: - 数据快照

/// 小组件不能直接持有 SwiftData 对象跨进程，先转成轻量快照
struct WidgetSnapshot {
    var todayExpense: Int = 0
    var todayCount: Int = 0
    var monthExpense: Int = 0
    var budget: Int = 0
    var recent: [Item] = []

    struct Item: Identifiable {
        let id: String
        let emoji: String
        let name: String
        let amount: Int
        let type: LedgerType
    }

    var budgetRatio: Double {
        guard budget > 0 else { return 0 }
        return min(1, Double(monthExpense) / Double(budget))
    }

    static let placeholder = WidgetSnapshot(
        todayExpense: 15400,
        todayCount: 3,
        monthExpense: 48150,
        budget: 350000,
        recent: [
            .init(id: "1", emoji: "🎬", name: "娱乐", amount: 6800, type: .expense),
            .init(id: "2", emoji: "🍜", name: "餐饮", amount: 8600, type: .expense),
            .init(id: "3", emoji: "🚇", name: "交通", amount: 600, type: .expense)
        ]
    )
}

// MARK: - Timeline Provider

struct LedgerProvider: TimelineProvider {

    func placeholder(in context: Context) -> LedgerEntry {
        LedgerEntry(date: .now, snapshot: .placeholder)
    }

    func getSnapshot(in context: Context, completion: @escaping (LedgerEntry) -> Void) {
        completion(LedgerEntry(date: .now, snapshot: loadSnapshot()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<LedgerEntry>) -> Void) {
        let entry = LedgerEntry(date: .now, snapshot: loadSnapshot())
        // 每 30 分钟刷新一次；App 内改动时会主动 reloadAllTimelines 立即刷新
        let next = Calendar.current.date(byAdding: .minute, value: 30, to: .now) ?? .now
        completion(Timeline(entries: [entry], policy: .after(next)))
    }

    // MARK: 读取数据

    private func loadSnapshot() -> WidgetSnapshot {
        var snapshot = WidgetSnapshot()

        // 预算
        snapshot.budget = LedgerSettings.monthlyBudget

        // 账目
        do {
            let container = LedgerSchema.makeContainer()
            let context = ModelContext(container)

            let all = try context.fetch(FetchDescriptor<LedgerRecord>())
            let calendar = Calendar.current
            let now = Date.now

            snapshot.todayExpense = all
                .filter { calendar.isDateInToday($0.date) && $0.type == .expense }
                .reduce(0) { $0 + $1.amountInCents }

            snapshot.todayCount = all
                .filter { calendar.isDateInToday($0.date) && $0.type != .neutral }
                .count

            snapshot.monthExpense = all
                .filter { calendar.isDate($0.date, equalTo: now, toGranularity: .month)
                          && $0.type == .expense }
                .reduce(0) { $0 + $1.amountInCents }

            snapshot.recent = all
                .filter { $0.type != .neutral }
                .sorted { $0.timestamp > $1.timestamp }
                .prefix(3)
                .map { record in
                    let category = LedgerSettings.category(for: record.type, id: record.categoryID)
                    return WidgetSnapshot.Item(
                        id: record.id,
                        emoji: category.emoji,
                        name: category.name,
                        amount: record.amountInCents,
                        type: record.type
                    )
                }
        } catch {
            // 读不到就返回空数据，小组件显示占位而不是崩掉
            return .placeholder
        }

        return snapshot
    }
}

// MARK: - Entry

struct LedgerEntry: TimelineEntry {
    let date: Date
    let snapshot: WidgetSnapshot
}

// MARK: - 小组件入口

struct XiaoZhangBenWidget: Widget {
    let kind = "XiaoZhangBenWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: LedgerProvider()) { entry in
            WidgetEntryView(entry: entry)
                .containerBackground(for: .widget) {
                    // 手账纸底
                    LinearGradient(
                        colors: [Color(hex: 0xFBF6EA), Color(hex: 0xF3EAD8)],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                }
        }
        .configurationDisplayName("小账本")
        .description("今日花费和最近几笔，一眼看清。")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

// MARK: - 视图分发

struct WidgetEntryView: View {
    @Environment(\.widgetFamily) private var family
    let entry: LedgerEntry

    var body: some View {
        switch family {
        case .systemMedium:
            MediumWidget(snapshot: entry.snapshot)
        case .systemLarge:
            LargeWidget(snapshot: entry.snapshot)
        default:
            SmallWidget(snapshot: entry.snapshot)
        }
    }
}

// MARK: - 小号

struct SmallWidget: View {
    let snapshot: WidgetSnapshot

    var body: some View {
        let parts = Money.split(cents: snapshot.todayExpense)

        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text("今日支出")
                    .font(.system(size: 10, weight: .semibold))
                    .tracking(1.3)
                    .foregroundStyle(Theme.ink2)
                Spacer()
                Text(dayStamp)
                    .font(.system(size: 9.5))
                    .foregroundStyle(Theme.ink3)
            }

            HStack(alignment: .firstTextBaseline, spacing: 1) {
                Text("¥")
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(Theme.ink2)
                Text(parts.whole)
                    .font(.system(size: 31, weight: .semibold, design: .rounded).monospacedDigit())
                    .tracking(-1.2)
                    .foregroundStyle(Theme.ink)
                    .minimumScaleFactor(0.6)
                    .lineLimit(1)
                Text(".\(parts.fraction)")
                    .font(.system(size: 14, weight: .medium))
                    .foregroundStyle(Theme.ink2)
            }
            .padding(.top, 9)

            Text("\(snapshot.todayCount) 笔记录")
                .font(.system(size: 9.5))
                .foregroundStyle(Theme.ink2)
                .padding(.top, 4)

            Spacer(minLength: 0)

            HStack {
                Text("本月 ¥" + Money.short(cents: snapshot.monthExpense))
                    .font(.system(size: 8.5).monospacedDigit())
                    .foregroundStyle(Theme.ink2)
                Spacer()
                Text(snapshot.budget > 0 ? "\(Int(snapshot.budgetRatio * 100))%" : "—")
                    .font(.system(size: 8.5).monospacedDigit())
                    .foregroundStyle(Theme.ink2)
            }
            BudgetBar(progress: snapshot.budgetRatio, height: 4)
                .padding(.top, 3)
        }
    }

    private var dayStamp: String {
        let f = DateFormatter()
        f.dateFormat = "M/d"
        return f.string(from: .now)
    }
}

// MARK: - 中号

struct MediumWidget: View {
    let snapshot: WidgetSnapshot

    var body: some View {
        let parts = Money.split(cents: snapshot.todayExpense)

        HStack(spacing: 10) {
            VStack(alignment: .leading, spacing: 0) {
                Text("今日支出")
                    .font(.system(size: 10, weight: .semibold))
                    .tracking(1.3)
                    .foregroundStyle(Theme.ink2)

                HStack(alignment: .firstTextBaseline, spacing: 1) {
                    Text("¥")
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(Theme.ink2)
                    Text(parts.whole)
                        .font(.system(size: 33, weight: .semibold, design: .rounded).monospacedDigit())
                        .tracking(-1.3)
                        .foregroundStyle(Theme.ink)
                        .minimumScaleFactor(0.6)
                        .lineLimit(1)
                    Text(".\(parts.fraction)")
                        .font(.system(size: 15, weight: .medium))
                        .foregroundStyle(Theme.ink2)
                }
                .padding(.top, 9)

                Text("\(snapshot.todayCount) 笔 · \(weekdayText)")
                    .font(.system(size: 9.5))
                    .foregroundStyle(Theme.ink2)
                    .padding(.top, 4)

                Spacer(minLength: 0)

                HStack {
                    Text("本月预算")
                        .font(.system(size: 8.5))
                        .foregroundStyle(Theme.ink2)
                    Spacer()
                    Text(snapshot.budget > 0 ? "\(Int(snapshot.budgetRatio * 100))%" : "未设")
                        .font(.system(size: 8.5).monospacedDigit())
                        .foregroundStyle(Theme.ink2)
                }
                BudgetBar(progress: snapshot.budgetRatio, height: 4)
                    .padding(.top, 3)
            }
            .frame(width: 118, alignment: .leading)

            Rectangle()
                .fill(Theme.dash)
                .frame(width: 1)
                .padding(.vertical, 2)

            VStack(alignment: .leading, spacing: 0) {
                Text("最近记录")
                    .font(.system(size: 9, weight: .semibold))
                    .tracking(1)
                    .foregroundStyle(Theme.ink3)
                    .padding(.bottom, 5)

                if snapshot.recent.isEmpty {
                    Text("今天还没有记录")
                        .font(.system(size: 10.5))
                        .foregroundStyle(Theme.ink3)
                    Spacer(minLength: 0)
                } else {
                    ForEach(snapshot.recent) { item in
                        HStack(spacing: 7) {
                            Text(item.emoji)
                                .font(.system(size: 12))
                            Text(item.name)
                                .font(.system(size: 11))
                                .foregroundStyle(Theme.ink)
                                .lineLimit(1)
                            Spacer(minLength: 4)
                            Text(item.type.sign + "¥" + Money.string(cents: item.amount))
                                .font(.system(size: 11, weight: .semibold).monospacedDigit())
                                .foregroundStyle(item.type == .income ? Theme.mintDeep : Theme.ink)
                                .lineLimit(1)
                                .minimumScaleFactor(0.8)
                        }
                        .padding(.vertical, 4)
                    }
                    Spacer(minLength: 0)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private var weekdayText: String {
        DateHelp.weekday(.now)
    }
}

// MARK: - 大号

struct LargeWidget: View {
    let snapshot: WidgetSnapshot

    var body: some View {
        let parts = Money.split(cents: snapshot.todayExpense)

        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 0) {
                    Text("今日支出")
                        .font(.system(size: 10, weight: .semibold))
                        .tracking(1.3)
                        .foregroundStyle(Theme.ink2)

                    HStack(alignment: .firstTextBaseline, spacing: 1) {
                        Text("¥")
                            .font(.system(size: 14, weight: .medium))
                            .foregroundStyle(Theme.ink2)
                        Text(parts.whole)
                            .font(.system(size: 36, weight: .semibold, design: .rounded).monospacedDigit())
                            .tracking(-1.4)
                            .foregroundStyle(Theme.ink)
                        Text(".\(parts.fraction)")
                            .font(.system(size: 16, weight: .medium))
                            .foregroundStyle(Theme.ink2)
                    }
                    .padding(.top, 7)

                    Text("\(snapshot.todayCount) 笔 · \(DateHelp.weekday(.now))")
                        .font(.system(size: 9.5))
                        .foregroundStyle(Theme.ink2)
                        .padding(.top, 4)
                }

                Spacer()

                VStack(alignment: .trailing, spacing: 0) {
                    Text("本月")
                        .font(.system(size: 10, weight: .semibold))
                        .tracking(1.3)
                        .foregroundStyle(Theme.ink2)

                    HStack(alignment: .firstTextBaseline, spacing: 1) {
                        Text("¥")
                            .font(.system(size: 10, weight: .medium))
                            .foregroundStyle(Theme.ink2)
                        Text(Money.string(cents: snapshot.monthExpense))
                            .font(.system(size: 21, weight: .semibold, design: .rounded).monospacedDigit())
                            .foregroundStyle(Theme.ink)
                    }
                    .padding(.top, 7)

                    if snapshot.budget > 0 {
                        Text("预算 \(Int(snapshot.budgetRatio * 100))%")
                            .font(.system(size: 8.5).monospacedDigit())
                            .foregroundStyle(Theme.ink2)
                            .padding(.top, 4)
                    }
                }
            }

            if snapshot.budget > 0 {
                BudgetBar(progress: snapshot.budgetRatio, height: 5)
                    .padding(.top, 10)
            }

            DashedDivider()
                .padding(.top, 10)
                .padding(.bottom, 8)

            Text("最近记录")
                .font(.system(size: 9, weight: .semibold))
                .tracking(1)
                .foregroundStyle(Theme.ink3)
                .padding(.bottom, 5)

            if snapshot.recent.isEmpty {
                Text("今天还没有记录")
                    .font(.system(size: 11))
                    .foregroundStyle(Theme.ink3)
                Spacer(minLength: 0)
            } else {
                ForEach(snapshot.recent) { item in
                    HStack(spacing: 8) {
                        Text(item.emoji)
                            .font(.system(size: 13))
                        Text(item.name)
                            .font(.system(size: 11.5))
                            .foregroundStyle(Theme.ink)
                        Spacer(minLength: 4)
                        Text(item.type.sign + "¥" + Money.string(cents: item.amount))
                            .font(.system(size: 11.5, weight: .semibold).monospacedDigit())
                            .foregroundStyle(item.type == .income ? Theme.mintDeep : Theme.ink)
                    }
                    .padding(.vertical, 5)
                }
                Spacer(minLength: 0)
            }
        }
    }
}

// MARK: - 预览

#Preview(as: .systemSmall) {
    XiaoZhangBenWidget()
} timeline: {
    LedgerEntry(date: .now, snapshot: .placeholder)
}

#Preview(as: .systemMedium) {
    XiaoZhangBenWidget()
} timeline: {
    LedgerEntry(date: .now, snapshot: .placeholder)
}