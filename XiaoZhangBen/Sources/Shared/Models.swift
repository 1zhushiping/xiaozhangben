//
//  Models.swift
//  小账本 —— App 与小组件共享的数据模型
//
//  说明：App 和 Widget 是两个独立的进程，必须通过 App Group 共享容器读写同一份数据。
//  所以模型层放 Shared 目录，两个 target 都会编译它。
//

import Foundation
import SwiftData

// MARK: - 收支类型

/// 三类账，对应微信记账本的「支出 / 收入 / 不计入」
/// 「不计入」用来放转账、信用卡还款这类不该算进消费的钱
enum LedgerType: String, Codable, CaseIterable, Identifiable {
    case expense = "expense"
    case income  = "income"
    case neutral = "none"

    var id: String { rawValue }

    var label: String {
        switch self {
        case .expense: return "支出"
        case .income:  return "收入"
        case .neutral: return "不计入"
        }
    }

    /// 金额前缀符号
    var sign: String {
        switch self {
        case .expense: return "-"
        case .income:  return "+"
        case .neutral: return ""
        }
    }
}

// MARK: - 记录

@Model
final class LedgerRecord {
    /// 本地生成的 ID
    @Attribute(.unique) var id: String
    /// 发生日期（只到天）
    var date: Date
    /// 精确到秒的时间戳，用于同一天内的排序
    var timestamp: Date
    /// 收支类型（存字符串，方便迁移）
    var typeRaw: String
    /// 分类 ID
    var categoryID: String
    /// 金额，单位「分」，整型避免浮点误差
    var amountInCents: Int
    /// 备注
    var note: String
    /// 微信账单的交易单号。手动记的账为空；有值时用于导入去重
    var wxTransactionID: String?
    /// 是否已全额退款（导入时标记，不计入消费）
    var refunded: Bool

    init(id: String = UUID().uuidString,
         date: Date,
         timestamp: Date = .now,
         type: LedgerType,
         categoryID: String,
         amountInCents: Int,
         note: String = "",
         wxTransactionID: String? = nil,
         refunded: Bool = false) {
        self.id = id
        self.date = date
        self.timestamp = timestamp
        self.typeRaw = type.rawValue
        self.categoryID = categoryID
        self.amountInCents = amountInCents
        self.note = note
        self.wxTransactionID = wxTransactionID
        self.refunded = refunded
    }

    var type: LedgerType {
        get { LedgerType(rawValue: typeRaw) ?? .expense }
        set { typeRaw = newValue.rawValue }
    }
}

// MARK: - 分类

/// 分类定义。存进 UserDefaults 而不是 SwiftData，因为它是配置、量小、
/// 且小组件要频繁读（读 UserDefaults 比开 SwiftData 容器轻得多）。
struct LedgerCategory: Codable, Identifiable, Hashable {
    var id: String
    var name: String
    var emoji: String

    init(id: String, name: String, emoji: String) {
        self.id = id
        self.name = name
        self.emoji = emoji
    }
}

enum DefaultCategories {
    static let expense: [LedgerCategory] = [
        .init(id: "e1",  name: "餐饮", emoji: "🍜"),
        .init(id: "e2",  name: "交通", emoji: "🚇"),
        .init(id: "e3",  name: "购物", emoji: "🛍"),
        .init(id: "e4",  name: "娱乐", emoji: "🎬"),
        .init(id: "e5",  name: "居住", emoji: "🏠"),
        .init(id: "e6",  name: "医疗", emoji: "💊"),
        .init(id: "e7",  name: "学习", emoji: "📖"),
        .init(id: "e8",  name: "人情", emoji: "🎁"),
        .init(id: "e9",  name: "通讯", emoji: "📮"),
        .init(id: "e10", name: "其他", emoji: "📌")
    ]

    static let income: [LedgerCategory] = [
        .init(id: "i1", name: "工资", emoji: "💰"),
        .init(id: "i2", name: "兼职", emoji: "💼"),
        .init(id: "i3", name: "理财", emoji: "📈"),
        .init(id: "i4", name: "红包", emoji: "🧧"),
        .init(id: "i5", name: "退款", emoji: "↩️"),
        .init(id: "i6", name: "其他", emoji: "📌")
    ]

    static let neutral: [LedgerCategory] = [
        .init(id: "n1", name: "转账",   emoji: "🔄"),
        .init(id: "n2", name: "信用卡", emoji: "💳"),
        .init(id: "n3", name: "借贷",   emoji: "🤝"),
        .init(id: "n4", name: "其他",   emoji: "📌")
    ]

    static func all(for type: LedgerType) -> [LedgerCategory] {
        switch type {
        case .expense: return expense
        case .income:  return income
        case .neutral: return neutral
        }
    }
}

// MARK: - 金额格式化

enum Money {
    /// 分 → "1,234.50"
    static func string(cents: Int) -> String {
        let negative = cents < 0
        let abs = Swift.abs(cents)
        let yuan = abs / 100
        let fen  = abs % 100

        let formatter = NumberFormatter()
        formatter.numberStyle = .decimal
        formatter.groupingSeparator = ","
        formatter.maximumFractionDigits = 0

        let whole = formatter.string(from: NSNumber(value: yuan)) ?? "\(yuan)"
        return (negative ? "-" : "") + whole + "." + String(format: "%02d", fen)
    }

    /// 分 → 整数部分与小数部分，方便大字排版分开设字号
    static func split(cents: Int) -> (whole: String, fraction: String) {
        let abs = Swift.abs(cents)
        let yuan = abs / 100
        let fen  = abs % 100
        let formatter = NumberFormatter()
        formatter.numberStyle = .decimal
        formatter.groupingSeparator = ","
        formatter.maximumFractionDigits = 0
        let whole = formatter.string(from: NSNumber(value: yuan)) ?? "\(yuan)"
        return (whole, String(format: "%02d", fen))
    }

    /// 分 → "3.5k" / "1.2万"，用于图表轴标签
    static func short(cents: Int) -> String {
        let yuan = Double(cents) / 100.0
        if yuan >= 10000 { return String(format: "%.1f万", yuan / 10000).replacingOccurrences(of: ".0万", with: "万") }
        if yuan >= 1000  { return String(format: "%.1fk", yuan / 1000).replacingOccurrences(of: ".0k", with: "k") }
        return String(Int(yuan.rounded()))
    }

    /// "12.34" → 1234 分
    static func cents(from string: String) -> Int? {
        let cleaned = string.replacingOccurrences(of: ",", with: "")
            .replacingOccurrences(of: "¥", with: "")
            .replacingOccurrences(of: "￥", with: "")
            .trimmingCharacters(in: .whitespacesAndNewlines)
        guard let value = Double(cleaned) else { return nil }
        return Int((Swift.abs(value) * 100).rounded())
    }
}

// MARK: - 日期工具

enum DateHelp {
    /// 2026-12 → "2026年12月"
    static func monthLabel(_ date: Date) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "zh_CN")
        f.dateFormat = "yyyy年M月"
        return f.string(from: date)
    }

    /// 同一天返回 "今天" / "昨天"，其余 "12月1日"
    static func dayLabel(_ date: Date) -> String {
        let cal = Calendar.current
        if cal.isDateInToday(date) { return "今天" }
        if cal.isDateInYesterday(date) { return "昨天" }
        let f = DateFormatter()
        f.locale = Locale(identifier: "zh_CN")
        f.dateFormat = "M月d日"
        return f.string(from: date)
    }

    /// "星期四"
    static func weekday(_ date: Date) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "zh_CN")
        f.dateFormat = "EEEE"
        return f.string(from: date)
    }

    /// 月初
    static func startOfMonth(_ date: Date) -> Date {
        let cal = Calendar.current
        var comps = cal.dateComponents([.year, .month], from: date)
        comps.day = 1
        return cal.date(from: comps) ?? date
    }

    /// 月份偏移（-1 表示上一个月）
    static func addMonths(_ months: Int, to date: Date) -> Date {
        Calendar.current.date(byAdding: .month, value: months, to: startOfMonth(date)) ?? date
    }

    /// 该月最后一天
    static func endOfMonth(_ date: Date) -> Date {
        let cal = Calendar.current
        let start = startOfMonth(date)
        return cal.date(byAdding: DateComponents(month: 1, day: -1), to: start) ?? date
    }
}