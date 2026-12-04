//
//  RecordSheet.swift
//  小账本 —— 记一笔面板
//

import SwiftUI

/// 面板打开模式
enum RecordSheetMode: Identifiable, Equatable {
    /// 新建
    case create
    /// 编辑已有记录
    case edit(LedgerRecord)

    var id: String {
        switch self {
        case .create: return "create"
        case .edit(let record): return record.id
        }
    }
}

struct RecordSheet: View {
    let mode: RecordSheetMode

    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss

    @State private var type: LedgerType = .expense
    @State private var categoryID: String = ""
    @State private var amountText: String = "0"
    @State private var note: String = ""
    @State private var date: Date = .now
    @State private var showDatePicker = false
    @State private var confirmDelete = false

    private var isEditing: Bool { if case .edit = mode { return true }; return false }

    private var categories: [LedgerCategory] {
        LedgerSettings.categories(for: type)
    }

    private var amountCents: Int {
        Money.cents(from: amountText) ?? 0
    }

    private var canSave: Bool { amountCents > 0 }

    var body: some View {
        VStack(spacing: 0) {
            header

            // 金额显示
            HStack(alignment: .firstTextBaseline, spacing: 2) {
                Spacer()
                Text("¥")
                    .font(.system(size: 19, weight: .medium))
                    .foregroundStyle(Theme.ink2)
                Text(amountText)
                    .font(.system(size: 38, weight: .semibold, design: .rounded))
                    .monospacedDigit()
                    .tracking(-1.4)
                    .foregroundStyle(amountCents > 0 ? Theme.ink : Theme.ink3)
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                BlinkingCaret()
            }
            .frame(minHeight: 60)
            .padding(.horizontal, 20)
            .padding(.bottom, 10)

            categoryGrid

            noteAndDate

            keypad
        }
        .background(PaperBackground())
        .presentationDetents([.height(680)])
        .presentationDragIndicator(.hidden)
        .presentationCornerRadius(22)
        .onAppear(perform: loadInitial)
        .confirmationDialog("删除这笔记录？", isPresented: $confirmDelete, titleVisibility: .visible) {
            Button("删除", role: .destructive, action: performDelete)
            Button("取消", role: .cancel) {}
        } message: {
            Text("删除后无法恢复。")
        }
    }

    // MARK: 顶部

    private var header: some View {
        HStack {
            Button {
                dismiss()
            } label: {
                Image(systemName: "xmark")
                    .font(.system(size: 16, weight: .medium))
                    .foregroundStyle(Theme.ink3)
                    .frame(width: 34, height: 34)
            }

            Spacer()

            // 三类型切换
            HStack(spacing: 0) {
                ForEach(LedgerType.allCases) { item in
                    Text(item.label)
                        .font(.system(size: 13, weight: type == item ? .semibold : .regular))
                        .tracking(0.4)
                        .foregroundStyle(type == item ? Theme.mintDeep : Theme.ink2)
                        .padding(.horizontal, 13)
                        .padding(.vertical, 6)
                        .background(
                            Capsule().fill(type == item ? Theme.mintLight : .clear)
                        )
                        .onTapGesture { switchType(to: item) }
                }
            }

            Spacer()

            if isEditing {
                Button("删除") { confirmDelete = true }
                    .font(.system(size: 12.5))
                    .foregroundStyle(Theme.danger)
                    .frame(width: 44, alignment: .trailing)
            } else {
                Color.clear.frame(width: 44)
            }
        }
        .padding(.horizontal, 18)
        .padding(.top, 14)
        .padding(.bottom, 6)
    }

    // MARK: 分类九宫格

    private var categoryGrid: some View {
        ScrollView {
            LazyVGrid(
                columns: Array(repeating: GridItem(.flexible(), spacing: 1), count: 5),
                spacing: 1
            ) {
                ForEach(Array(categories.enumerated()), id: \.element.id) { index, category in
                    let selected = category.id == categoryID
                    let color = Theme.categoryColor(index: index)

                    VStack(spacing: 5) {
                        Text(category.emoji)
                            .font(.system(size: 19))
                            .frame(width: 42, height: 42)
                            .background(
                                Circle()
                                    .fill(selected ? Theme.mintLight : Theme.paper)
                            )
                            .overlay(
                                Circle()
                                    .strokeBorder(selected ? color : .clear, lineWidth: 1.5)
                            )
                            .scaleEffect(selected ? 1.05 : 1.0)
                            .shadow(color: selected ? color.opacity(0.45) : .clear,
                                    radius: 7, y: 3)

                        Text(category.name)
                            .font(.system(size: 10, weight: selected ? .semibold : .regular))
                            .foregroundStyle(selected ? Theme.mintDeep : Theme.ink2)
                            .lineLimit(1)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 9)
                    .contentShape(Rectangle())
                    .onTapGesture {
                        withAnimation(.easeOut(duration: 0.16)) { categoryID = category.id }
                    }
                }
            }
            .padding(.horizontal, 12)
        }
        .frame(maxHeight: 256)
        .scrollIndicators(.hidden)
        .overlay(alignment: .top) {
            DashedDivider().padding(.horizontal, 0)
        }
    }

    // MARK: 备注与日期

    private var noteAndDate: some View {
        HStack(spacing: 9) {
            Button {
                showDatePicker = true
            } label: {
                HStack(spacing: 4) {
                    Image(systemName: "calendar")
                        .font(.system(size: 11))
                    Text(DateHelp.dayLabel(date))
                        .font(.system(size: 12))
                }
                .foregroundStyle(Theme.ink2)
                .padding(.horizontal, 10)
                .padding(.vertical, 9)
                .background(
                    RoundedRectangle(cornerRadius: Theme.chipRadius, style: .continuous)
                        .fill(Theme.ink.opacity(0.045))
                )
            }
            .buttonStyle(.plain)
            .sheet(isPresented: $showDatePicker) {
                DatePickerSheet(date: $date)
                    .presentationDetents([.height(420)])
            }

            TextField("写点什么…", text: $note)
                .font(.system(size: 13))
                .foregroundStyle(Theme.ink)
                .textFieldStyle(.plain)
                .padding(.horizontal, 12)
                .padding(.vertical, 9)
                .background(
                    RoundedRectangle(cornerRadius: Theme.chipRadius, style: .continuous)
                        .fill(Theme.ink.opacity(0.045))
                )
                .submitLabel(.done)
        }
        .padding(.horizontal, 16)
        .padding(.top, 9)
        .padding(.bottom, 10)
        .overlay(alignment: .top) {
            DashedDivider()
        }
    }

    // MARK: 数字键盘

    private var keypad: some View {
        VStack(spacing: 1) {
            // 1-9
            ForEach(0..<3, id: \.self) { row in
                HStack(spacing: 1) {
                    ForEach(1...3, id: \.self) { column in
                        digitButton("\(row * 3 + column)")
                    }
                }
            }
            // 小数点 / 0 / 退格
            HStack(spacing: 1) {
                keyButton(title: ".", small: false) { appendDigit(".") }
                digitButton("0")
                backspaceButton
            }
            // 保存并再记 / 完成
            HStack(spacing: 1) {
                Button(action: { save(andContinue: true) }) {
                    Text("保存并再记")
                        .font(.system(size: 13))
                        .foregroundStyle(Theme.ink2)
                        .frame(maxWidth: .infinity)
                        .frame(height: 51)
                        .background(Theme.card.opacity(0.92))
                }
                .buttonStyle(KeypadButtonStyle())
                .disabled(!canSave)

                Button(action: { save(andContinue: false) }) {
                    Text("完成")
                        .font(.system(size: 15, weight: .semibold))
                        .tracking(1)
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity)
                        .frame(height: 51)
                        .background(canSave ? Theme.mint : Color(hex: 0xA8DFC8))
                }
                .buttonStyle(PlainButtonStyle())
                .disabled(!canSave)
            }
        }
        .background(Theme.ink.opacity(0.07))
        .padding(.top, 1)
    }

    private func digitButton(_ digit: String) -> some View {
        Button {
            appendDigit(digit)
        } label: {
            Text(digit)
                .font(.system(size: 21))
                .monospacedDigit()
                .foregroundStyle(Theme.ink)
                .frame(maxWidth: .infinity)
                .frame(height: 51)
                .background(Theme.card.opacity(0.92))
        }
        .buttonStyle(KeypadButtonStyle())
    }

    private var backspaceButton: some View {
        Button {
            deleteLast()
        } label: {
            Image(systemName: "delete.left")
                .font(.system(size: 17))
                .foregroundStyle(Theme.ink2)
                .frame(maxWidth: .infinity)
                .frame(height: 51)
                .background(Theme.card.opacity(0.92))
        }
        .buttonStyle(KeypadButtonStyle())
    }

    private func keyButton(title: String, small: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(.system(size: small ? 13 : 21))
                .foregroundStyle(small ? Theme.ink2 : Theme.ink)
                .frame(maxWidth: .infinity)
                .frame(height: 51)
                .background(Theme.card.opacity(0.92))
        }
        .buttonStyle(KeypadButtonStyle())
    }

    // MARK: 逻辑

    private func loadInitial() {
        switch mode {
        case .create:
            type = .expense
            // 默认选第一个分类，省一次点击
            categoryID = LedgerSettings.categories(for: .expense).first?.id ?? "e1"
            amountText = "0"
            note = ""
            date = .now
        case .edit(let record):
            type = record.type
            categoryID = record.categoryID
            amountText = Money.string(cents: record.amountInCents)
                .replacingOccurrences(of: ",", with: "")
            note = record.note
            date = record.date
        }
    }

    private func switchType(to newType: LedgerType) {
        guard newType != type else { return }
        type = newType
        // 换类型时分类要跟着换，否则会存一个不属于该类型的分类 ID
        categoryID = LedgerSettings.categories(for: newType).first?.id ?? ""
    }

    private func appendDigit(_ digit: String) {
        // 小数点单独处理
        if digit == "." {
            if !amountText.contains(".") { amountText += "." }
            return
        }

        // 已经是 0 且没有小数点，直接替换（避免出现 05）
        if amountText == "0" {
            amountText = digit
            return
        }

        let parts = amountText.split(separator: ".", omittingEmptySubsequences: false)

        // 整数位最多 7 位
        if parts.count == 1, parts[0].count >= 7 { return }
        // 小数位最多 2 位
        if parts.count == 2, parts[1].count >= 2 { return }

        amountText += digit
    }

    private func deleteLast() {
        if amountText.count <= 1 {
            amountText = "0"
        } else {
            amountText.removeLast()
        }
    }

    private func save(andContinue: Bool) {
        guard canSave, !categoryID.isEmpty else { return }

        switch mode {
        case .create:
            let record = LedgerRecord(
                date: Calendar.current.startOfDay(for: date),
                timestamp: date,
                type: type,
                categoryID: categoryID,
                amountInCents: amountCents,
                note: note
            )
            context.insert(record)
        case .edit(let record):
            record.type = type
            record.categoryID = categoryID
            record.amountInCents = amountCents
            record.note = note
            record.date = Calendar.current.startOfDay(for: date)
            record.timestamp = date
        }

        try? context.save()
        WidgetRefresher.reload()

        if andContinue {
            // 保存并再记：清空金额和备注，类型与分类保留
            amountText = "0"
            note = ""
        } else {
            dismiss()
        }
    }

    private func performDelete() {
        if case .edit(let record) = mode {
            context.delete(record)
            try? context.save()
            WidgetRefresher.reload()
        }
        dismiss()
    }
}

// MARK: - 键盘按压反馈

private struct KeypadButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .background(configuration.isPressed ? Theme.paper : Theme.card.opacity(0.92))
    }
}

// MARK: - 闪烁光标

private struct BlinkingCaret: View {
    @State private var visible = true

    var body: some View {
        Rectangle()
            .fill(Theme.mint)
            .frame(width: 1.5, height: 30)
            .opacity(visible ? 1 : 0)
            .padding(.leading, 2)
            .onAppear {
                withAnimation(.easeInOut(duration: 0.5).repeatForever(autoreverses: true)) {
                    visible.toggle()
                }
            }
    }
}

// MARK: - 日期选择

private struct DatePickerSheet: View {
    @Binding var date: Date
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Button("取消") { dismiss() }
                    .foregroundStyle(Theme.ink2)
                Spacer()
                Text("选择日期")
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(Theme.ink)
                Spacer()
                Button("确定") { dismiss() }
                    .fontWeight(.semibold)
                    .foregroundStyle(Theme.mintDeep)
            }
            .font(.system(size: 15))
            .padding(.horizontal, 20)
            .padding(.top, 18)

            DatePicker("", selection: $date, in: ...Date.now, displayedComponents: .date)
                .datePickerStyle(.graphical)
                .labelsHidden()
                .tint(Theme.mint)
                .padding(.horizontal, 12)
                .padding(.bottom, 12)
        }
        .background(PaperBackground())
    }
}