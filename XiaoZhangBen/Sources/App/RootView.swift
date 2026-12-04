//
//  RootView.swift
//  小账本 —— 主框架
//

import SwiftUI
import SwiftData

struct RootView: View {
    @State private var tab: Tab = .detail
    @State private var month: Date = DateHelp.startOfMonth(.now)
    @State private var sheetMode: RecordSheetMode?

    enum Tab: Hashable {
        case detail, chart, mine
    }

    var body: some View {
        ZStack {
            PaperBackground()

            VStack(spacing: 0) {
                if tab != .mine {
                    header
                }

                Group {
                    switch tab {
                    case .detail:
                        DetailView(month: $month, sheetMode: $sheetMode)
                    case .chart:
                        ChartView(month: $month)
                    case .mine:
                        MineView()
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }

            VStack {
                Spacer()
                tabBar
            }
        }
        .sheet(item: $sheetMode) { mode in
            RecordSheet(mode: mode)
        }
        .tint(Theme.mintDeep)
    }

    // MARK: 顶部

    private var header: some View {
        VStack(spacing: 0) {
            HStack {
                Text("小 账 本")
                    .font(.system(size: 12.5, weight: .medium))
                    .tracking(2.5)
                    .foregroundStyle(Theme.ink3)
                Spacer()
            }
            .frame(height: 30)

            HStack {
                Text(DateHelp.monthLabel(month))
                    .font(.system(size: 22, weight: .semibold))
                    .tracking(-0.2)
                    .foregroundStyle(Theme.ink)
                    .contentTransition(.numericText())

                Spacer()

                HStack(spacing: 2) {
                    monthArrow(systemName: "chevron.left", enabled: true) {
                        withAnimation(.easeOut(duration: 0.2)) {
                            month = DateHelp.addMonths(-1, to: month)
                        }
                    }
                    monthArrow(systemName: "chevron.right",
                               enabled: canGoForward) {
                        withAnimation(.easeOut(duration: 0.2)) {
                            month = DateHelp.addMonths(1, to: month)
                        }
                    }
                }
            }
            .frame(height: 38)
        }
        .padding(.horizontal, 18)
        .padding(.top, 8)
    }

    /// 不能翻到未来月份
    private var canGoForward: Bool {
        DateHelp.addMonths(1, to: month) <= DateHelp.startOfMonth(.now)
    }

    private func monthArrow(systemName: String,
                            enabled: Bool,
                            action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: systemName)
                .font(.system(size: 14, weight: .medium))
                .foregroundStyle(enabled ? Theme.ink2 : Color(hex: 0xDCD2C2))
                .frame(width: 32, height: 32)
                .contentShape(Circle())
        }
        .buttonStyle(.plain)
        .disabled(!enabled)
    }

    // MARK: 底部导航

    private var tabBar: some View {
        HStack(spacing: 0) {
            tabButton(.detail, icon: "list.bullet.rectangle", label: "明细")
            tabButton(.chart, icon: "chart.pie", label: "图表")

            // 中间的记一笔
            Button {
                sheetMode = .create
            } label: {
                VStack(spacing: 3) {
                    Image(systemName: "plus")
                        .font(.system(size: 20, weight: .light))
                        .foregroundStyle(.white)
                        .frame(width: 36, height: 36)
                        .background(
                            Circle().fill(
                                LinearGradient(colors: [Color(hex: 0x4FD4A4), Theme.mint],
                                               startPoint: .topLeading,
                                               endPoint: .bottomTrailing)
                            )
                        )
                        .shadow(color: Theme.mint.opacity(0.55), radius: 7, y: 5)
                        .offset(y: -3)
                    Text("记一笔")
                        .font(.system(size: 9.5))
                        .tracking(0.6)
                        .foregroundStyle(Theme.ink2)
                }
                .frame(maxWidth: .infinity)
            }
            .buttonStyle(.plain)

            tabButton(.mine, icon: "square.grid.2x2", label: "我的")
        }
        .padding(.top, 8)
        .padding(.bottom, 4)
        .background(
            TabBarBackground()
        )
    }

    private func tabButton(_ target: Tab, icon: String, label: String) -> some View {
        let selected = tab == target
        return Button {
            tab = target
        } label: {
            VStack(spacing: 3) {
                Image(systemName: icon)
                    .font(.system(size: 17, weight: selected ? .semibold : .regular))
                    .foregroundStyle(selected ? Theme.mintDeep : Color(hex: 0xB3A794))
                Text(label)
                    .font(.system(size: 9.5))
                    .tracking(0.6)
                    .foregroundStyle(selected ? Theme.mintDeep : Color(hex: 0xB3A794))
            }
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.plain)
    }
}

// MARK: - 导航栏背景

private struct TabBarBackground: View {
    var body: some View {
        Rectangle()
            .fill(.ultraThinMaterial)
            .overlay(
                Rectangle()
                    .fill(Theme.card.opacity(0.82))
            )
            .overlay(alignment: .top) {
                Rectangle()
                    .fill(Theme.ink.opacity(0.07))
                    .frame(height: 0.5)
            }
            .ignoresSafeArea(edges: .bottom)
    }
}