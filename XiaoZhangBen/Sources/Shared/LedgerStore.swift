//
//  LedgerStore.swift
//  小账本 —— 共享存储
//
//  关键点：App 和 Widget 是两个进程。
//  - 账目数据：SwiftData 容器放在 App Group 的共享目录里，两边用同一个 URL
//  - 分类 / 预算：存 App Group 的 UserDefaults，小组件读取成本最低
//

import Foundation
import SwiftData

public enum AppGroup {
    /// entitlements 里申请的组名
    public static let identifier = "group.com.qiuxiaozhangben.ledger"

    /// 侧载时免费签名工具会把 App Group 换成「原组名 + TeamID」这种形式，
    /// 并写进 Info.plist 的 ALTAppGroups。这里优先读它，读不到再用默认值。
    /// 这样无论用 AltStore / SideStore / Sideloadly 还是自己签名，都能找对容器。
    public static var effectiveIdentifier: String {
        // 1) 侧载工具注入的键
        if let alt = Bundle.main.object(forInfoDictionaryKey: "ALTAppGroups") as? [String],
           let first = alt.first, !first.isEmpty {
            return first
        }
        // 2) 自定义键（我们自己可以往 Info.plist 塞）
        if let custom = Bundle.main.object(forInfoDictionaryKey: "XZBAppGroup") as? String,
           !custom.isEmpty {
            return custom
        }
        // 3) 默认
        return identifier
    }

    public static var defaults: UserDefaults {
        UserDefaults(suiteName: effectiveIdentifier) ?? .standard
    }

    /// App Group 共享容器目录
    public static var containerURL: URL {
        // 先用 entitlements 里申请的那个
        if let url = FileManager.default.containerURL(
            forSecurityApplicationGroupIdentifier: identifier) {
            return url
        }
        // 侧载被改名的情况
        if effectiveIdentifier != identifier,
           let url = FileManager.default.containerURL(
            forSecurityApplicationGroupIdentifier: effectiveIdentifier) {
            return url
        }
        // 完全没有 App Group（免费账号被剥离）：退到 App 沙盒。
        // 此时主 App 和小组件各用各的容器，小组件读不到数据，会显示空状态。
        return FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
    }

    /// 当前是否真的拿到了共享容器
    public static var hasSharedContainer: Bool {
        FileManager.default.containerURL(
            forSecurityApplicationGroupIdentifier: identifier) != nil
        || (effectiveIdentifier != identifier &&
            FileManager.default.containerURL(
                forSecurityApplicationGroupIdentifier: effectiveIdentifier) != nil)
    }
}

// MARK: - SwiftData 容器

public enum LedgerSchema {
    public static let models: [any PersistentModel.Type] = [LedgerRecord.self]

    /// 共享容器，App 与 Widget 都调这个
    public static func makeContainer() -> ModelContainer {
        let url = AppGroup.containerURL.appendingPathComponent("XiaoZhangBen.store")
        let config = ModelConfiguration(url: url)

        do {
            return try ModelContainer(for: Schema(models), configurations: config)
        } catch {
            // 模型变更导致旧库不兼容时，删除重建（宁可丢数据也不让 App 打不开）
            try? FileManager.default.removeItem(at: url)
            do {
                return try ModelContainer(for: Schema(models), configurations: config)
            } catch {
                fatalError("无法建立数据库：\(error.localizedDescription)")
            }
        }
    }
}

// MARK: - 配置存储（分类 / 预算）

public struct LedgerSettings {
    private static let categoriesKey = "ledger.categories.v1"
    private static let budgetKey     = "ledger.budget.cents"

    // ---- 分类 ----

    /// 读取三组分类；首次运行时写入默认值
    public static func categories() -> [LedgerType: [LedgerCategory]] {
        let defaults = AppGroup.defaults
        if let data = defaults.data(forKey: categoriesKey),
           let decoded = try? JSONDecoder().decode([String: [LedgerCategory]].self, from: data) {
            var result: [LedgerType: [LedgerCategory]] = [:]
            for type in LedgerType.allCases {
                result[type] = decoded[type.rawValue] ?? DefaultCategories.all(for: type)
            }
            return result
        }
        let fresh: [LedgerType: [LedgerCategory]] = [
            .expense: DefaultCategories.expense,
            .income:  DefaultCategories.income,
            .neutral: DefaultCategories.neutral
        ]
        save(categories: fresh)
        return fresh
    }

    public static func categories(for type: LedgerType) -> [LedgerCategory] {
        categories()[type] ?? DefaultCategories.all(for: type)
    }

    public static func save(categories: [LedgerType: [LedgerCategory]]) {
        var dict: [String: [LedgerCategory]] = [:]
        for (type, list) in categories { dict[type.rawValue] = list }
        if let data = try? JSONEncoder().encode(dict) {
            AppGroup.defaults.set(data, forKey: categoriesKey)
        }
    }

    public static func category(for type: LedgerType, id: String) -> LedgerCategory {
        categories(for: type).first { $0.id == id }
            ?? LedgerCategory(id: id, name: "已删除", emoji: "❓")
    }

    // ---- 预算 ----

    /// 每月预算（分）。0 表示未设置
    public static var monthlyBudget: Int {
        get { AppGroup.defaults.integer(forKey: budgetKey) }
        set { AppGroup.defaults.set(max(0, newValue), forKey: budgetKey) }
    }
}

// MARK: - 统计

public struct LedgerStats {
    public let totalExpense: Int
    public let totalIncome: Int
    public let count: Int

    public var balance: Int { totalIncome - totalExpense }

    public init(records: [LedgerRecord]) {
        var expense = 0, income = 0
        for record in records {
            switch record.type {
            case .expense: expense += record.amountInCents
            case .income:  income  += record.amountInCents
            case .neutral: break
            }
        }
        self.totalExpense = expense
        self.totalIncome = income
        self.count = records.count
    }

    /// 按分类聚合，降序
    public static func byCategory(records: [LedgerRecord]) -> [(id: String, total: Int)] {
        var buckets: [String: Int] = [:]
        for record in records {
            buckets[record.categoryID, default: 0] += record.amountInCents
        }
        return buckets
            .map { (id: $0.key, total: $0.value) }
            .sorted { $0.total > $1.total }
    }
}