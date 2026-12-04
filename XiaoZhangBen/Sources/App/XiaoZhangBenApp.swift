//
//  XiaoZhangBenApp.swift
//  小账本 —— App 入口
//

import SwiftUI
import SwiftData
import WidgetKit

@main
struct XiaoZhangBenApp: App {
    /// 整个 App 共用一个 SwiftData 容器
    let container = LedgerSchema.makeContainer()

    var body: some Scene {
        WindowGroup {
            RootView()
                .modelContainer(container)
                .preferredColorScheme(.light)
        }
    }
}

// MARK: - 刷新小组件

/// 数据一变就要叫醒 WidgetKit，否则小组件会一直显示旧数字
public enum WidgetRefresher {
    public static func reload() {
        WidgetCenter.shared.reloadAllTimelines()
    }
}