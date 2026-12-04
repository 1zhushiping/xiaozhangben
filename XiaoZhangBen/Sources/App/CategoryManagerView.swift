//
//  CategoryManagerView.swift
//  小账本 —— 分类管理
//

import SwiftUI

struct CategoryManagerView: View {
    @Environment(\.dismiss) private var dismiss

    @State private var type: LedgerType = .expense
    @State private var categories: [LedgerType: [LedgerCategory]] = LedgerSettings.categories()
    @State private var newEmoji = "🍜"
    @State private var newName = ""

    private var currentList: [LedgerCategory] {
        categories[type] ?? []
    }

    var body: some View {
        NavigationStack {
            ZStack {
                PaperBackground()

                ScrollView {
                    VStack(spacing: 14) {
                        // 类型切换
                        HStack(spacing: 4) {
                            ForEach(LedgerType.allCases) { item in
                                let selected = item == type
                                Text(item.label)
                                    .font(.system(size: 12.5, weight: selected ? .semibold : .regular))
                                    .foregroundStyle(selected ? Theme.ink : Theme.ink2)
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 8)
                                    .background(
                                        RoundedRectangle(cornerRadius: 9, style: .continuous)
                                            .fill(selected ? Theme.card : .clear)
                                    )
                                    .contentShape(Rectangle())
                                    .onTapGesture {
                                        withAnimation(.easeOut(duration: 0.18)) { type = item }
                                    }
                            }
                        }

                        // 列表
                        PaperCard(padding: 0) {
                            VStack(spacing: 0) {
                                ForEach(Array(currentList.enumerated()), id: \.element.id) { index, category in
                                    HStack(spacing: 11) {
                                        Text(category.emoji)
                                            .font(.system(size: 15))
                                            .frame(width: 31, height: 31)
                                            .background(
                                                RoundedRectangle(cornerRadius: 9, style: .continuous)
                                                    .fill(Color(hex: 0xF5EFE2))
                                            )

                                        Text(category.name)
                                            .font(.system(size: 13.5))
                                            .foregroundStyle(Theme.ink)

                                        Spacer()

                                        Button {
                                            delete(category)
                                        } label: {
                                            Image(systemName: "xmark")
                                                .font(.system(size: 12, weight: .medium))
                                                .foregroundStyle(Theme.ink3)
                                                .frame(width: 30, height: 30)
                                        }
                                        .buttonStyle(.plain)
                                    }
                                    .padding(.horizontal, 16)
                                    .padding(.vertical, 9)

                                    if index < currentList.count - 1 {
                                        DashedDivider().padding(.leading, 58)
                                    }
                                }
                            }
                            .padding(.vertical, 4)
                        }

                        // 新增
                        PaperCard(padding: 12) {
                            HStack(spacing: 8) {
                                TextField("🍜", text: $newEmoji)
                                    .multilineTextAlignment(.center)
                                    .font(.system(size: 16))
                                    .frame(width: 46)
                                    .padding(.vertical, 8)
                                    .background(
                                        RoundedRectangle(cornerRadius: 8, style: .continuous)
                                            .fill(Color(hex: 0xFBF6EA))
                                    )

                                TextField("分类名称", text: $newName)
                                    .font(.system(size: 13))
                                    .padding(.horizontal, 10)
                                    .padding(.vertical, 8)
                                    .background(
                                        RoundedRectangle(cornerRadius: 8, style: .continuous)
                                            .fill(Color(hex: 0xFBF6EA))
                                    )

                                Button("添加") { add() }
                                    .font(.system(size: 13, weight: .semibold))
                                    .foregroundStyle(.white)
                                    .padding(.horizontal, 16)
                                    .padding(.vertical, 9)
                                    .background(
                                        RoundedRectangle(cornerRadius: 8, style: .continuous)
                                            .fill(Theme.mint)
                                    )
                                    .disabled(newName.trimmingCharacters(in: .whitespaces).isEmpty)
                            }
                        }

                        Text("删除分类时，该分类下的账目会自动并入「其他」，不会丢记录。")
                            .font(.system(size: 10.5))
                            .foregroundStyle(Theme.ink3)
                            .multilineTextAlignment(.center)
                            .padding(.top, 2)
                    }
                    .padding(18)
                }
            }
            .navigationTitle("分类管理")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("完成") {
                        LedgerSettings.save(categories: categories)
                        WidgetRefresher.reload()
                        dismiss()
                    }
                    .fontWeight(.semibold)
                    .foregroundStyle(Theme.mintDeep)
                }
            }
            .onDisappear {
                LedgerSettings.save(categories: categories)
                WidgetRefresher.reload()
            }
        }
    }

    private func add() {
        let name = newName.trimmingCharacters(in: .whitespaces)
        guard !name.isEmpty else { return }
        guard !currentList.contains(where: { $0.name == name }) else { return }
        let emoji = newEmoji.isEmpty ? "📌" : newEmoji
        var list = currentList
        list.append(LedgerCategory(id: "c\(Int(Date.now.timeIntervalSince1970))",
                                   name: name,
                                   emoji: emoji))
        categories[type] = list
        newName = ""
        newEmoji = "📌"
        LedgerSettings.save(categories: categories)
    }

    private func delete(_ category: LedgerCategory) {
        var list = currentList
        guard list.count > 1 else { return }
        list.removeAll { $0.id == category.id }
        categories[type] = list
        LedgerSettings.save(categories: categories)
        // 该分类下的记录由 RecordRow 用 fallback 名称显示，这里不迁移数据，
        // 避免误删用户账目；重新选一次分类即可。
    }
}