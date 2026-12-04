//
//  ChartView.swift
//  小账本 —— 图表页
//

import SwiftUI
import SwiftData
import Charts

struct ChartView: View {
    @Binding var month: Date
    @Query private var allRecords: [LedgerRecord]

    @State private var selectedType: LedgerType = .expense

    private var monthRecords: [LedgerRecord] {
        allRecords
            .filter { Calendar.current.isDate($0.date, equalTo: month, toGranularity: .month) }
            .filter { $0.type == selectedType }
    }

    private var total: Int {
        monthRecords.reduce(0) { $0 + $1.amountInCents }
    }

    private var byCategory: [(id: String, total: Int)] {
        LedgerStats.byCategory(records: monthRecords)
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 12) {
                typeSegment
                    .padding(.top, 6)

                if monthRecords.isEmpty {
                    emptyState
                } else {
                    donutCard
                    rankCard
                    trendCard
                }
            }
            .padding(.horizontal, 18)
            .padding(.bottom, 100)
        }
        .scrollIndicators(.hidden)
    }

    // MARK: 类型切换

    private var typeSegment: some View {
        HStack(spacing: 4) {
            ForEach(LedgerType.allCases) { type in
                let selected = type == selectedType
                Text(type.label)
                    .font(.system(size: 12.5, weight: selected ? .semibold : .regular))
                    .foregroundStyle(selected ? Theme.ink : Theme.ink2)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 8)
                    .background(
                        RoundedRectangle(cornerRadius: 9, style: .continuous)
                            .fill(selected ? Theme.card : .clear)
                            .shadow(color: selected ? Color(hex: 0x78644B).opacity(0.22) : .clear,
                                    radius: 3, y: 2)
                    )
                    .contentShape(Rectangle())
                    .onTapGesture {
                        withAnimation(.easeOut(duration: 0.18)) { selectedType = type }
                    }
            }
        }
    }

    // MARK: 环形图

    private var donutCard: some View {
        PaperCard(padding: 16) {
            HStack(spacing: 10) {
                // 环形
                ZStack {
                    Circle()
                        .stroke(Theme.track, lineWidth: 18)
                        .frame(width: 108, height: 108)

                    ForEach(Array(byCategory.enumerated()), id: \.element.id) { index, item in
                        Circle()
                            .trim(from: startAngle(at: index),
                                  to: startAngle(at: index) + sweepAngle(for: item.total))
                            .stroke(color(for: item.id),
                                    style: StrokeStyle(lineWidth: 18, lineCap: .butt))
                            .frame(width: 108, height: 108)
                            .rotationEffect(.degrees(-90))
                    }

                    VStack(spacing: 3) {
                        Text("\(selectedType.label)合计")
                            .font(.system(size: 9.5))
                            .tracking(1.2)
                            .foregroundStyle(Theme.ink2)
                        Text("¥" + Money.string(cents: total))
                            .font(Theme.numberFont(14.5))
                            .tracking(-0.4)
                            .foregroundStyle(Theme.ink)
                    }
                }
                .frame(width: 146, height: 146)

                // 图例
                VStack(alignment: .leading, spacing: 8) {
                    ForEach(Array(byCategory.prefix(5).enumerated()), id: \.element.id) { index, item in
                        HStack(spacing: 8) {
                            RoundedRectangle(cornerRadius: 2)
                                .fill(color(for: item.id))
                                .frame(width: 7, height: 7)
                            Text(categoryName(for: item.id))
                                .font(.system(size: 12))
                                .foregroundStyle(Theme.ink)
                                .lineLimit(1)
                            Spacer(minLength: 4)
                            Text("\(percentage(for: item.total))%")
                                .font(.system(size: 11.5, weight: .semibold).monospacedDigit())
                                .foregroundStyle(Theme.ink2)
                        }
                    }
                    if byCategory.count > 5 {
                        HStack(spacing: 8) {
                            RoundedRectangle(cornerRadius: 2)
                                .fill(Color(hex: 0xDDD2BF))
                                .frame(width: 7, height: 7)
                            Text("其他 \(byCategory.count - 5) 类")
                                .font(.system(size: 12))
                                .foregroundStyle(Theme.ink)
                            Spacer(minLength: 4)
                            Text("·").foregroundStyle(Theme.ink2)
                        }
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
    }

    // MARK: 排行

    private var rankCard: some View {
        PaperCard(padding: 16) {
            VStack(spacing: 0) {
                HStack {
                    Text("分类排行")
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(Theme.ink)
                    Spacer()
                    Text("共 \(monthRecords.count) 笔")
                        .font(.system(size: 11))
                        .foregroundStyle(Theme.ink2)
                }
                .padding(.bottom, 10)

                DashedDivider()

                VStack(spacing: 0) {
                    ForEach(Array(byCategory.enumerated()), id: \.element.id) { index, item in
                        HStack(spacing: 11) {
                            Text(categoryEmoji(for: item.id))
                                .font(.system(size: 17))
                                .frame(width: 39, height: 39)
                                .background(
                                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                                        .fill(color(for: item.id).opacity(0.13))
                                )

                            VStack(spacing: 6) {
                                HStack(alignment: .firstTextBaseline) {
                                    Text(categoryName(for: item.id))
                                        .font(.system(size: 13.5, weight: .medium))
                                        .foregroundStyle(Theme.ink)
                                    Text("\(percentage(for: item.total))%")
                                        .font(.system(size: 10.5).monospacedDigit())
                                        .foregroundStyle(Theme.ink3)
                                    Spacer()
                                    Text("¥" + Money.string(cents: item.total))
                                        .font(Theme.numberFont(13))
                                        .foregroundStyle(Theme.ink)
                                }

                                GeometryReader { geo in
                                    ZStack(alignment: .leading) {
                                        Capsule().fill(Theme.track)
                                        Capsule()
                                            .fill(color(for: item.id))
                                            .frame(width: geo.size.width * barRatio(for: item.total))
                                    }
                                }
                                .frame(height: 6)
                            }
                        }
                        .padding(.vertical, 9)
                    }
                }
                .padding(.top, 4)
            }
        }
    }

    // MARK: 趋势

    private var trendCard: some View {
        // 近 6 个月支出
        let months: [Date] = (0..<6).reversed().map { DateHelp.addMonths(-$0, to: month) }
        let values: [Int] = months.map { m in
            allRecords
                .filter { Calendar.current.isDate($0.date, equalTo: m, toGranularity: .month) }
                .filter { $0.type == .expense }
                .reduce(0) { $0 + $1.amountInCents }
        }
        let maxValue = max(values.max() ?? 0, 1)

        return PaperCard(padding: 16) {
            VStack(spacing: 0) {
                HStack {
                    Text("近六个月支出")
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(Theme.ink)
                    Spacer()
                    Text("最高 ¥" + Money.string(cents: maxValue))
                        .font(.system(size: 11))
                        .foregroundStyle(Theme.ink2)
                }
                .padding(.bottom, 10)

                DashedDivider()

                Chart {
                    ForEach(Array(months.enumerated()), id: \.offset) { index, m in
                        BarMark(
                            x: .value("月份", monthShort(m)),
                            y: .value("支出", Double(values[index]) / 100)
                        )
                        .foregroundStyle(
                            Calendar.current.isDate(m, equalTo: month, toGranularity: .month)
                            ? AnyShapeStyle(LinearGradient(
                                colors: [Color(hex: 0x57D6A6), Theme.mint],
                                startPoint: .top, endPoint: .bottom))
                            : AnyShapeStyle(Color(hex: 0xEFE6D3))
                        )
                        .cornerRadius(5)
                        .annotation(position: .top, spacing: 4) {
                            if values[index] > 0 {
                                Text(Money.short(cents: values[index]))
                                    .font(.system(size: 9.5).monospacedDigit())
                                    .foregroundStyle(Theme.ink3)
                            }
                        }
                    }
                }
                .chartXAxis {
                    AxisMarks { _ in
                        AxisValueLabel()
                            .font(.system(size: 10.5))
                            .foregroundStyle(Theme.ink2)
                    }
                }
                .chartYAxis(.hidden)
                .frame(height: 140)
                .padding(.top, 16)
            }
        }
    }

    // MARK: 空状态

    private var emptyState: some View {
        VStack(spacing: 12) {
            Text("📊").font(.system(size: 44)).opacity(0.7)
            Text("\(DateHelp.monthLabel(month)) 没有\(selectedType.label)")
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(Theme.ink)
            Text("记几笔之后，这里会长出环图和排行。")
                .font(.system(size: 12.5))
                .foregroundStyle(Theme.ink2)
        }
        .padding(.top, 70)
        .frame(maxWidth: .infinity)
    }

    // MARK: 辅助

    private func color(for categoryID: String) -> Color {
        let list = LedgerSettings.categories(for: selectedType)
        let index = list.firstIndex { $0.id == categoryID } ?? 0
        return Theme.categoryColor(index: index)
    }

    private func categoryName(for id: String) -> String {
        LedgerSettings.category(for: selectedType, id: id).name
    }

    private func categoryEmoji(for id: String) -> String {
        LedgerSettings.category(for: selectedType, id: id).emoji
    }

    private func percentage(for amount: Int) -> Int {
        guard total > 0 else { return 0 }
        return Int((Double(amount) / Double(total) * 100).rounded())
    }

    private func percentageRatio(for amount: Int) -> Double {
        guard total > 0 else { return 0 }
        return Double(amount) / Double(total)
    }

    /// 排行条按最大值归一化，最长那条占满，视觉上才有「排行」的感觉
    private func barRatio(for amount: Int) -> Double {
        guard let top = byCategory.first?.total, top > 0 else { return 0 }
        return max(0.04, Double(amount) / Double(top))
    }

    /// 该分类之前所有分类的占比之和，作为圆环起点
    private func startAngle(at index: Int) -> Double {
        guard total > 0 else { return 0 }
        let previous = byCategory.prefix(index).reduce(0) { $0 + $1.total }
        return Double(previous) / Double(total)
    }

    private func sweepAngle(for amount: Int) -> Double {
        guard total > 0 else { return 0 }
        // 留一点缝，让相邻扇形分开
        let raw = Double(amount) / Double(total)
        return max(raw - 0.008, 0.004)
    }

    private func monthShort(_ date: Date) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "zh_CN")
        f.dateFormat = "M月"
        return f.string(from: date)
    }
}