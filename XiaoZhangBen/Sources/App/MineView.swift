//
//  MineView.swift
//  小账本 —— 我的
//

import SwiftUI
import SwiftData
import UniformTypeIdentifiers

struct MineView: View {
    @Environment(\.modelContext) private var context
    @Query private var allRecords: [LedgerRecord]

    @State private var showBudgetEditor = false
    @State private var budgetInput = ""
    @State private var showCategoryManager = false
    @State private var showImporter = false
    @State private var showClearConfirm = false
    @State private var exportURL: URL?
    @State private var showShare = false

    var body: some View {
        ScrollView {
            VStack(spacing: 12) {
                settingsGroup
                widgetPreview
                dataGroup
                syncExplanation
                footer
            }
            .padding(.horizontal, 18)
            .padding(.top, 12)
            .padding(.bottom, 100)
        }
        .scrollIndicators(.hidden)
        .sheet(isPresented: $showBudgetEditor) { budgetSheet }
        .sheet(isPresented: $showCategoryManager) { CategoryManagerView() }
        .sheet(isPresented: $showImporter) {
            BillImportView()
        }
        .sheet(isPresented: $showShare, onDismiss: { exportURL = nil }) {
            if let exportURL {
                ShareSheet(url: exportURL)
                    .presentationDetents([.medium, .large])
            }
        }
        .alert("清空所有数据？", isPresented: $showClearConfirm) {
            Button("清空", role: .destructive, action: clearAll)
            Button("取消", role: .cancel) {}
        } message: {
            Text("全部账目会被删除且无法恢复。建议先导出备份。")
        }
    }

    // MARK: 设置

    private var settingsGroup: some View {
        PaperCard(padding: 0) {
            VStack(spacing: 0) {
                row(icon: "🎯", title: "本月预算",
                    value: LedgerSettings.monthlyBudget > 0
                        ? "¥" + Money.string(cents: LedgerSettings.monthlyBudget)
                        : "未设置") {
                    budgetInput = LedgerSettings.monthlyBudget > 0
                        ? String(LedgerSettings.monthlyBudget / 100)
                        : ""
                    showBudgetEditor = true
                }

                DashedDivider().padding(.leading, 50)

                row(icon: "🏷", title: "分类管理",
                    value: "\(totalCategories) 个") {
                    showCategoryManager = true
                }
            }
            .padding(.vertical, 2)
        }
    }

    private var totalCategories: Int {
        LedgerType.allCases.reduce(0) {
            $0 + LedgerSettings.categories(for: $1).count
        }
    }

    // MARK: 小组件预览

    private var widgetPreview: some View {
        VStack(spacing: 0) {
            HStack {
                Text("桌面小组件")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(Theme.ink)
                Spacer()
                Text("今日花费 + 最近几笔")
                    .font(.system(size: 10.5))
                    .tracking(0.4)
                    .foregroundStyle(Theme.ink3)
            }
            .padding(.horizontal, 4)
            .padding(.bottom, 10)

            VStack(alignment: .leading, spacing: 10) {
                WidgetPreviewSmall()
                    .frame(width: 158, height: 158)
                WidgetPreviewMedium()
                    .frame(width: 300, height: 145)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(12)
            .background(
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .fill(
                        LinearGradient(
                            colors: [Color(hex: 0x2F4440), Color(hex: 0x1E2B29)],
                            startPoint: .topLeading, endPoint: .bottomTrailing
                        )
                    )
            )
        }
        .padding(.top, 4)
    }

    // MARK: 数据

    private var dataGroup: some View {
        PaperCard(padding: 0) {
            VStack(spacing: 0) {
                row(icon: "🔄", title: "从微信账单同步",
                    value: "导入 CSV", iconBackground: Color(hex: 0xE9F7F0)) {
                    showImporter = true
                }

                DashedDivider().padding(.leading, 50)

                row(icon: "📤", title: "导出 CSV",
                    value: "\(allRecords.count) 笔") {
                    exportCSV()
                }

                DashedDivider().padding(.leading, 50)

                row(icon: "🗑", title: "清空所有数据",
                    value: "", danger: true,
                    iconBackground: Color(hex: 0xFBEBE8)) {
                    showClearConfirm = true
                }
            }
            .padding(.vertical, 2)
        }
    }

    // MARK: 同步说明

    private var syncExplanation: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("关于「同步」的实话")
                .font(.system(size: 11.5, weight: .semibold))
                .foregroundStyle(Theme.ink)

            Text("微信没有开放个人账单的实时接口，任何 App 都读不到你钱包里的流水。唯一可行的路是导入微信导出的账单文件：")
                .font(.system(size: 11))
                .foregroundStyle(Theme.ink2)
                .lineSpacing(4)

            Text("""
            微信 → 我 → 服务 → 钱包 → 账单
            右上角「···」→ 账单下载
            → 用于个人对账 → 选时间 → 填邮箱 → 验证身份
            → 邮件收压缩包，解压后拿 CSV 导进来
            """)
            .font(.system(size: 11))
            .foregroundStyle(Theme.mintDeep)
            .lineSpacing(5)

            Text("单次最多几个月，看一整年就分几次导。重复导入不会重复记账。")
                .font(.system(size: 10.5))
                .foregroundStyle(Theme.ink3)
                .lineSpacing(4)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .fill(Theme.card.opacity(0.6))
        )
    }

    private var footer: some View {
        VStack(spacing: 6) {
            Text("所有账目只留在这台设备的本地存储里，不上传、不联网。")
            Text("账目与小组件通过 App Group 共享同一份数据。")
        }
        .font(.system(size: 10.5))
        .foregroundStyle(Theme.ink3)
        .multilineTextAlignment(.center)
        .lineSpacing(4)
        .padding(.top, 6)
    }

    // MARK: 通用行

    private func row(icon: String,
                     title: String,
                     value: String,
                     danger: Bool = false,
                     iconBackground: Color = Color(hex: 0xF5EFE2),
                     action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 12) {
                Text(icon)
                    .font(.system(size: 15))
                    .frame(width: 29, height: 29)
                    .background(
                        RoundedRectangle(cornerRadius: 9, style: .continuous)
                            .fill(iconBackground)
                    )

                Text(title)
                    .font(.system(size: 14.5))
                    .foregroundStyle(danger ? Theme.danger : Theme.ink)

                Spacer()

                Text(value)
                    .font(.system(size: 12.5).monospacedDigit())
                    .foregroundStyle(Theme.ink2)

                Image(systemName: "chevron.right")
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(Theme.ink3)
            }
            .padding(.horizontal, 15)
            .padding(.vertical, 13)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }

    // MARK: 预算编辑

    private var budgetSheet: some View {
        VStack(spacing: 18) {
            Text("设置每月预算")
                .font(.system(size: 16, weight: .semibold))
                .foregroundStyle(Theme.ink)
                .padding(.top, 24)

            TextField("例如 3000", text: $budgetInput)
                .keyboardType(.decimalPad)
                .multilineTextAlignment(.center)
                .font(.system(size: 26, weight: .semibold, design: .rounded))
                .padding(.vertical, 12)
                .background(
                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .fill(Theme.card)
                )
                .padding(.horizontal, 30)

            HStack(spacing: 10) {
                Button("取消") { showBudgetEditor = false }
                    .font(.system(size: 15))
                    .foregroundStyle(Theme.ink2)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 13)
                    .background(
                        RoundedRectangle(cornerRadius: 12, style: .continuous)
                            .fill(Theme.card)
                    )

                Button("保存") { saveBudget() }
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 13)
                    .background(
                        RoundedRectangle(cornerRadius: 12, style: .continuous)
                            .fill(Theme.mint)
                    )
            }
            .padding(.horizontal, 30)

            Button("清除预算") {
                LedgerSettings.monthlyBudget = 0
                WidgetRefresher.reload()
                showBudgetEditor = false
            }
            .font(.system(size: 12.5))
            .foregroundStyle(Theme.danger)

            Spacer()
        }
        .background(PaperBackground())
        .presentationDetents([.height(330)])
    }

    private func saveBudget() {
        if let cents = Money.cents(from: budgetInput), cents > 0 {
            LedgerSettings.monthlyBudget = cents
            WidgetRefresher.reload()
        } else {
            LedgerSettings.monthlyBudget = 0
        }
        showBudgetEditor = false
    }

    // MARK: 导出

    private func exportCSV() {
        let rows = allRecords.sorted { $0.timestamp > $1.timestamp }
        guard !rows.isEmpty else { return }

        var csv = "\u{FEFF}日期,类型,分类,金额,备注\n"
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"

        for record in rows {
            let category = LedgerSettings.category(for: record.type, id: record.categoryID)
            let note = record.note.replacingOccurrences(of: "\"", with: "\"\"")
            let date = formatter.string(from: record.date)
            let amount = String(format: "%.2f", Double(record.amountInCents) / 100)
            csv += "\(date),\(record.type.label),\(category.name),\(amount),\"\(note)\"\n"
        }

        let name = "小账本_\(formatter.string(from: .now)).csv"
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(name)

        do {
            try csv.data(using: .utf8)?.write(to: url)
            exportURL = url
            showShare = true
        } catch {
            // 写临时文件失败时静默忽略，避免弹错误打断
        }
    }

    private func clearAll() {
        for record in allRecords { context.delete(record) }
        try? context.save()
        LedgerSettings.monthlyBudget = 0
        WidgetRefresher.reload()
    }
}

// MARK: - 分享面板

/// 用 UIActivityViewController 包一层，比 ShareLink 更能控制文件名
private struct ShareSheet: UIViewControllerRepresentable {
    let url: URL

    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: [url], applicationActivities: nil)
    }

    func updateUIViewController(_ controller: UIActivityViewController, context: Context) {}
}

// MARK: - 小组件预览（App 内展示用）

private struct WidgetPreviewSmall: View {
    @Query private var records: [LedgerRecord]

    private var todayRecords: [LedgerRecord] {
        records.filter { Calendar.current.isDateInToday($0.date) }
    }
    private var todayExpense: Int {
        todayRecords.filter { $0.type == .expense }.reduce(0) { $0 + $1.amountInCents }
    }
    private var monthExpense: Int {
        let now = Date.now
        return records
            .filter { Calendar.current.isDate($0.date, equalTo: now, toGranularity: .month) }
            .filter { $0.type == .expense }
            .reduce(0) { $0 + $1.amountInCents }
    }

    var body: some View {
        let parts = Money.split(cents: todayExpense)
        let budget = LedgerSettings.monthlyBudget
        let ratio = budget > 0 ? min(1, Double(monthExpense) / Double(budget)) : 0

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
                Text("¥").font(.system(size: 13, weight: .medium)).foregroundStyle(Theme.ink2)
                Text(parts.whole)
                    .font(.system(size: 30, weight: .semibold, design: .rounded).monospacedDigit())
                    .tracking(-1.2)
                    .foregroundStyle(Theme.ink)
                Text(".\(parts.fraction)")
                    .font(.system(size: 14, weight: .medium))
                    .foregroundStyle(Theme.ink2)
            }
            .padding(.top, 9)

            Text("\(todayRecords.count) 笔记录")
                .font(.system(size: 9.5))
                .foregroundStyle(Theme.ink2)
                .padding(.top, 4)

            Spacer()

            HStack {
                Text("本月 ¥" + Money.short(cents: monthExpense))
                    .font(.system(size: 8.5).monospacedDigit())
                    .foregroundStyle(Theme.ink2)
                Spacer()
                Text(budget > 0 ? "\(Int(ratio * 100))%" : "—")
                    .font(.system(size: 8.5).monospacedDigit())
                    .foregroundStyle(Theme.ink2)
            }
            BudgetBar(progress: ratio, height: 4)
                .padding(.top, 3)
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 13)
        .background(widgetPaper)
    }

    private var dayStamp: String {
        let f = DateFormatter()
        f.dateFormat = "M/d"
        return f.string(from: .now)
    }

    private var widgetPaper: some View {
        RoundedRectangle(cornerRadius: 20, style: .continuous)
            .fill(
                LinearGradient(colors: [Color(hex: 0xFBF6EA), Color(hex: 0xF3EAD8)],
                               startPoint: .topLeading, endPoint: .bottomTrailing)
            )
    }
}

private struct WidgetPreviewMedium: View {
    @Query private var records: [LedgerRecord]

    private var todayRecords: [LedgerRecord] {
        records.filter { Calendar.current.isDateInToday($0.date) }
    }
    private var todayExpense: Int {
        todayRecords.filter { $0.type == .expense }.reduce(0) { $0 + $1.amountInCents }
    }
    private var recent: [LedgerRecord] {
        records.filter { $0.type != .neutral }
            .sorted { $0.timestamp > $1.timestamp }
            .prefix(3)
            .map { $0 }
    }

    var body: some View {
        let parts = Money.split(cents: todayExpense)

        HStack(spacing: 10) {
            VStack(alignment: .leading, spacing: 0) {
                Text("今日支出")
                    .font(.system(size: 10, weight: .semibold))
                    .tracking(1.3)
                    .foregroundStyle(Theme.ink2)

                HStack(alignment: .firstTextBaseline, spacing: 1) {
                    Text("¥").font(.system(size: 13, weight: .medium)).foregroundStyle(Theme.ink2)
                    Text(parts.whole)
                        .font(.system(size: 32, weight: .semibold, design: .rounded).monospacedDigit())
                        .tracking(-1.3)
                        .foregroundStyle(Theme.ink)
                    Text(".\(parts.fraction)")
                        .font(.system(size: 15, weight: .medium))
                        .foregroundStyle(Theme.ink2)
                }
                .padding(.top, 9)

                Text("\(todayRecords.count) 笔 · \(DateHelp.weekday(.now))")
                    .font(.system(size: 9.5))
                    .foregroundStyle(Theme.ink2)
                    .padding(.top, 4)

                Spacer()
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

                ForEach(recent) { record in
                    let category = LedgerSettings.category(for: record.type, id: record.categoryID)
                    HStack(spacing: 7) {
                        Text(category.emoji).font(.system(size: 12))
                        Text(category.name)
                            .font(.system(size: 11))
                            .foregroundStyle(Theme.ink)
                            .lineLimit(1)
                        Spacer(minLength: 4)
                        Text(record.type.sign + "¥" + Money.string(cents: record.amountInCents))
                            .font(.system(size: 11, weight: .semibold).monospacedDigit())
                            .foregroundStyle(record.type == .income ? Theme.mintDeep : Theme.ink)
                    }
                    .padding(.vertical, 4)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 14)
        .background(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .fill(
                    LinearGradient(colors: [Color(hex: 0xFBF6EA), Color(hex: 0xF3EAD8)],
                                   startPoint: .topLeading, endPoint: .bottomTrailing)
                )
        )
    }
}