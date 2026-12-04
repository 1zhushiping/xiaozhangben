//
//  DetailView.swift
//  小账本 —— 明细页
//

import SwiftUI
import SwiftData

struct DetailView: View {
    /// 当前月份
    @Binding var month: Date
    @Environment(\.modelContext) private var context
    @Query private var records: [LedgerRecord]

    /// 记一笔面板
    @Binding var sheetMode: RecordSheetMode?

    private var monthRecords: [LedgerRecord] {
        records.filter { Calendar.current.isDate($0.date, equalTo: month, toGranularity: .month) }
               .sorted { $0.timestamp > $1.timestamp }
    }

    private var stats: LedgerStats { LedgerStats(records: monthRecords) }

    /// 按日分组
    private var dayGroups: [(day: Date, records: [LedgerRecord])] {
        let calendar = Calendar.current
        var buckets: [Date: [LedgerRecord]] = [:]
        for record in monthRecords {
            let day = calendar.startOfDay(for: record.date)
            buckets[day, default: []].append(record)
        }
        return buckets
            .map { (day: $0.key, records: $0.value.sorted { $0.timestamp > $1.timestamp }) }
            .sorted { $0.day > $1.day }
    }

    var body: some View {
        ScrollView {
            LazyVStack(spacing: 0) {
                amountCard
                    .padding(.horizontal, 18)
                    .padding(.top, 14)

                if monthRecords.isEmpty {
                    emptyState
                } else {
                    ForEach(dayGroups, id: \.day) { group in
                        daySection(group.day, records: group.records)
                    }
                    Text("共 \(monthRecords.count) 笔 · 长按一行可快速删除")
                        .font(.system(size: 11))
                        .foregroundStyle(Theme.ink3)
                        .padding(.top, 18)
                        .padding(.bottom, 8)
                }
            }
            .padding(.bottom, 92)
        }
        .scrollIndicators(.hidden)
    }

    // MARK: 金额卡

    private var amountCard: some View {
        PaperCard(padding: 18) {
            VStack(alignment: .leading, spacing: 0) {

                HStack(spacing: 6) {
                    Circle()
                        .fill(Theme.mint)
                        .frame(width: 5, height: 5)
                    Text("\(DateHelp.monthLabel(month)) 总支出")
                        .font(.system(size: 11.5, weight: .medium))
                        .tracking(1.6)
                        .foregroundStyle(Theme.ink2)
                }

                // 大字金额：整数与小数分开设字号
                let parts = Money.split(cents: stats.totalExpense)
                HStack(alignment: .firstTextBaseline, spacing: 1) {
                    Text("¥")
                        .font(.system(size: 21, weight: .medium))
                        .foregroundStyle(Theme.ink2)
                        .padding(.trailing, 2)
                    Text(parts.whole)
                        .font(Theme.amountFont(41))
                        .foregroundStyle(Theme.ink)
                        .tracking(-1.4)
                    Text(".\(parts.fraction)")
                        .font(.system(size: 21, weight: .medium))
                        .foregroundStyle(Theme.ink2)
                        .tracking(-0.5)
                }
                .padding(.top, 7)

                DashedDivider()
                    .padding(.top, 15)
                    .padding(.bottom, 13)

                HStack(spacing: 0) {
                    statItem(title: "本月收入",
                             value: "¥" + Money.string(cents: stats.totalIncome),
                             highlight: true)
                    verticalDash
                    statItem(title: "本月结余",
                             value: "¥" + Money.string(cents: stats.balance),
                             highlight: false)
                    verticalDash
                    statItem(title: "记账笔数",
                             value: "\(stats.count) 笔",
                             highlight: false)
                }

                // 预算进度
                if LedgerSettings.monthlyBudget > 0 {
                    budgetSection
                        .padding(.top, 14)
                }
            }
        }
        // 和纸胶带压在卡片右上角
        .overlay(alignment: .topTrailing) {
            WashiTape()
                .offset(x: -26, y: -9)
                .allowsHitTesting(false)
        }
    }

    /// 竖虚线分隔
    private var verticalDash: some View {
        VStack(spacing: 3) {
            ForEach(0..<7, id: \.self) { _ in
                Circle()
                    .fill(Theme.dash)
                    .frame(width: 1, height: 2)
            }
        }
        .frame(width: 1, height: 28)
        .padding(.horizontal, 10)
    }

    private func statItem(title: String, value: String, highlight: Bool) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title)
                .font(.system(size: 10.5))
                .tracking(0.6)
                .foregroundStyle(Theme.ink2)
            Text(value)
                .font(Theme.numberFont(15))
                .tracking(-0.2)
                .foregroundStyle(highlight ? Theme.mintDeep : Theme.ink)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.leading, 0)
    }

    private var budgetSection: some View {
        let budget = LedgerSettings.monthlyBudget
        let used = stats.totalExpense
        let ratio = Double(used) / Double(budget)
        let remaining = budget - used

        return VStack(spacing: 7) {
            HStack(spacing: 0) {
                Text("预算 ")
                    .font(.system(size: 10.5))
                    .foregroundStyle(Theme.ink2)
                Text("¥" + Money.string(cents: budget))
                    .font(.system(size: 11.5, weight: .semibold))
                    .foregroundStyle(Theme.ink)
                Text("　已用 \(Int((ratio * 100).rounded()))%")
                    .font(.system(size: 10.5))
                    .foregroundStyle(Theme.ink2)

                Spacer()

                Text(remaining >= 0
                     ? "还剩 ¥" + Money.string(cents: remaining)
                     : "超支 ¥" + Money.string(cents: -remaining))
                    .font(.system(size: 11, weight: .semibold).monospacedDigit())
                    .foregroundStyle(remaining >= 0 ? Theme.mintDeep : Theme.danger)
            }

            BudgetBar(progress: ratio, warn: ratio >= 0.9)
        }
    }

    // MARK: 日期分组

    private func daySection(_ day: Date, records: [LedgerRecord]) -> some View {
        let expense = records.filter { $0.type == .expense }.reduce(0) { $0 + $1.amountInCents }
        let income  = records.filter { $0.type == .income }.reduce(0) { $0 + $1.amountInCents }

        return VStack(spacing: 0) {
            HStack(alignment: .firstTextBaseline) {
                HStack(spacing: 7) {
                    Text(DateHelp.dayLabel(day))
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(Theme.ink)
                    Text(DateHelp.weekday(day))
                        .font(.system(size: 11.5))
                        .tracking(0.5)
                        .foregroundStyle(Theme.ink2)
                }
                Spacer()
                HStack(spacing: 10) {
                    if expense > 0 {
                        Text("支出 " + Money.string(cents: expense))
                            .font(.system(size: 11).monospacedDigit())
                            .foregroundStyle(Theme.ink3)
                    }
                    if income > 0 {
                        Text("收入 " + Money.string(cents: income))
                            .font(.system(size: 11).monospacedDigit())
                            .foregroundStyle(Theme.ink3)
                    }
                }
            }
            .padding(.horizontal, 22)
            .padding(.bottom, 8)

            DashedDivider()
                .padding(.horizontal, 22)

            VStack(spacing: 0) {
                ForEach(records) { record in
                    Button {
                        sheetMode = .edit(record)
                    } label: {
                        RecordRow(record: record) {
                            delete(record)
                        }
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.top, 9)
            .padding(.horizontal, 16)
        }
        .padding(.top, 14)
    }

    private func delete(_ record: LedgerRecord) {
        context.delete(record)
        try? context.save()
        WidgetRefresher.reload()
    }

    // MARK: 空状态

    private var emptyState: some View {
        VStack(spacing: 0) {
            Text("📜")
                .font(.system(size: 46))
                .opacity(0.85)
                .padding(.bottom, 14)

            Text("这张纸还是空的")
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(Theme.ink)
                .padding(.bottom, 8)

            Text("点下面的「+」记下第一笔\n或者从微信账单同步历史记录")
                .font(.system(size: 12.5))
                .foregroundStyle(Theme.ink2)
                .multilineTextAlignment(.center)
                .lineSpacing(5)
        }
        .padding(.top, 52)
        .padding(.horizontal, 34)
        .frame(maxWidth: .infinity)
    }
}

// MARK: - 单条记录

struct RecordRow: View {
    let record: LedgerRecord
    /// 长按删除回调，由外层负责真正删库
    var onDelete: () -> Void

    @State private var pressed = false

    private var category: LedgerCategory {
        LedgerSettings.category(for: record.type, id: record.categoryID)
    }

    private var color: Color {
        let list = LedgerSettings.categories(for: record.type)
        let index = list.firstIndex { $0.id == record.categoryID } ?? 0
        return Theme.categoryColor(index: index)
    }

    var body: some View {
        HStack(spacing: 12) {
            // 分类图标
            Text(category.emoji)
                .font(.system(size: 19))
                .frame(width: 39, height: 39)
                .background(
                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .fill(color.opacity(0.13))
                )

            VStack(alignment: .leading, spacing: 2) {
                Text(category.name)
                    .font(.system(size: 14.5, weight: .medium))
                    .foregroundStyle(Theme.ink)
                Text(record.note.isEmpty
                     ? (record.type == .neutral ? "不计入收支" : " ")
                     : record.note)
                    .font(.system(size: 11))
                    .foregroundStyle(Theme.ink2)
                    .lineLimit(1)
            }

            Spacer(minLength: 8)

            Text(record.type.sign + "¥" + Money.string(cents: record.amountInCents))
                .font(Theme.numberFont(16.5))
                .tracking(-0.4)
                .foregroundStyle(amountColor)
        }
        .padding(.vertical, 9)
        .padding(.horizontal, 6)
        .background(
            RoundedRectangle(cornerRadius: 11, style: .continuous)
                .fill(pressed ? Theme.ink.opacity(0.04) : .clear)
        )
        .contentShape(Rectangle())
        .simultaneousGesture(
            DragGesture(minimumDistance: 0)
                .onChanged { _ in pressed = true }
                .onEnded { _ in pressed = false }
        )
        .onLongPressGesture(minimumDuration: 0.6) {
            onDelete()
        }
    }

    private var amountColor: Color {
        switch record.type {
        case .expense: return Theme.ink
        case .income:  return Theme.mintDeep
        case .neutral: return Theme.ink3
        }
    }
}