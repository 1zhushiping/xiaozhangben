//
//  WeChatBillParser.swift
//  小账本 —— 微信支付账单 CSV 解析器
//
//  背景（必须先看）：
//  微信没有开放个人账单的实时接口，任何第三方 App 都读不到你钱包里的流水。
//  唯一合规可行的路径是「导出账单文件 → 导入解析」。
//
//  导出路径：微信 → 我 → 服务 → 钱包 → 账单 → 右上角「···」→ 账单下载
//            → 用于个人对账 → 选时间范围 → 填邮箱 → 验证身份
//            → 邮件收到压缩包（解压密码发到「微信支付」公众号）
//
//  文件格式（实测）：
//  - 前 16 行是说明信息，第 17 行是表头，第 18 行起是数据
//  - 表头：交易时间,交易类型,交易对方,商品,收/支,金额(元),支付方式,当前状态,交易单号,商户单号,备注
//  - 金额可能带 ¥ 前缀，可能带千分位逗号
//  - 历史版本列名有差异，所以这里用「模糊匹配表头」而不是写死列序号
//

import Foundation

// MARK: - 解析结果

public struct ParsedBillRow {
    public let date: Date
    public let timestamp: Date
    public let type: LedgerType
    public let categoryID: String
    public let amountInCents: Int
    public let note: String
    public let transactionID: String
    public let refunded: Bool
}

public struct BillParseResult {
    public let rows: [ParsedBillRow]
    /// 已全额退款、需要剔除的支出笔数
    public let refundedCount: Int
    /// 表头所在行号（调试用）
    public let headerLineIndex: Int

    public var expenseTotal: Int {
        rows.filter { $0.type == .expense }.reduce(0) { $0 + $1.amountInCents }
    }
    public var incomeTotal: Int {
        rows.filter { $0.type == .income }.reduce(0) { $0 + $1.amountInCents }
    }
}

public enum BillParseError: LocalizedError {
    case noHeader
    case missingColumns
    case empty

    public var errorDescription: String? {
        switch self {
        case .noHeader:
            return "没找到表头。请确认导出的是「微信支付账单」，且文件是 CSV 格式。"
        case .missingColumns:
            return "缺少必要列（交易时间 / 收·支 / 金额）。"
        case .empty:
            return "文件里没有可识别的流水。"
        }
    }
}

// MARK: - 解析器

public enum WeChatBillParser {

    public static func parse(text: String) throws -> BillParseResult {
        // 去掉 BOM
        let content = text.hasPrefix("\u{FEFF}")
            ? String(text.dropFirst())
            : text

        let lines = content.components(separatedBy: .newlines)

        // 找表头：必须同时出现「交易时间」和「收/支」
        guard let headerIndex = lines.prefix(40).firstIndex(where: {
            $0.contains("交易时间") && $0.contains("收/支")
        }) else {
            throw BillParseError.noHeader
        }

        let header = splitCSVLine(lines[headerIndex])
            .map { $0.replacingOccurrences(of: "\u{FEFF}", with: "")
                     .replacingOccurrences(of: " ", with: "") }

        func column(_ candidates: [String]) -> Int? {
            // 先精确匹配
            for name in candidates {
                if let idx = header.firstIndex(of: name) { return idx }
            }
            // 再模糊包含
            for (idx, title) in header.enumerated() {
                for name in candidates where title.contains(name) { return idx }
            }
            return nil
        }

        guard
            let cTime   = column(["交易时间", "时间"]),
            let cIO     = column(["收/支", "收支"]),
            let cAmount = column(["金额(元)", "金额"])
        else {
            throw BillParseError.missingColumns
        }

        let cType  = column(["交易类型"])
        let cWho   = column(["交易对方", "对方"])
        let cProd  = column(["商品", "商品说明"])
        let cState = column(["当前状态", "状态"])
        let cTxn   = column(["交易单号"])

        func field(_ f: [String], _ idx: Int?) -> String {
            guard let idx, idx < f.count else { return "" }
            return f[idx].trimmingCharacters(in: .whitespacesAndNewlines)
        }

        var rows: [ParsedBillRow] = []
        var refundedCount = 0

        for line in lines.dropFirst(headerIndex + 1) {
            guard !line.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { continue }
            let f = splitCSVLine(line)

            let ioText = field(f, cIO).replacingOccurrences(of: " ", with: "")
            // 跳过汇总行 / 空行
            guard ioText.contains("收入") || ioText.contains("支出") else { continue }

            let timeText = field(f, cTime)
            guard let date = parseDate(timeText) else { continue }

            let state = field(f, cState)
            let isRefunded = state.contains("已全额退款") || state.contains("退款成功")

            let tradeType = field(f, cType)
            let who       = field(f, cWho)
            let product   = field(f, cProd)

            // ---- 判定收支类型 ----
            let rawType: LedgerType = ioText.contains("收入") ? .income : .expense
            let type = isNeutral(tradeType: tradeType,
                                 who: who,
                                 product: product) ? .neutral : rawType

            // ---- 分类 ----
            let categoryID: String
            switch type {
            case .expense:
                categoryID = mapExpenseCategory(tradeType: tradeType, who: who, product: product)
            case .income:
                categoryID = mapIncomeCategory(tradeType: tradeType,
                                               who: who,
                                               product: product,
                                               note: field(f, cTxn))
            case .neutral:
                categoryID = "n1"
            }

            // ---- 金额 ----
            guard let cents = Money.cents(from: field(f, cAmount)) else { continue }

            if isRefunded && type == .expense { refundedCount += 1 }

            // ---- 备注：优先商品名，其次对方 ----
            var note = product.isEmpty ? who : product
            note = note.replacingOccurrences(of: "\n", with: " ")
                       .trimmingCharacters(in: .whitespaces)
            if note.count > 20 { note = String(note.prefix(20)) }

            let txn = field(f, cTxn).replacingOccurrences(of: "\"", with: "")
                                    .replacingOccurrences(of: " ", with: "")

            rows.append(
                ParsedBillRow(
                    date: date,
                    timestamp: date,
                    type: type,
                    categoryID: categoryID,
                    amountInCents: cents,
                    note: note,
                    transactionID: txn.isEmpty ? "wx\(Int(date.timeIntervalSince1970))\(cents)" : txn,
                    refunded: isRefunded
                )
            )
        }

        guard !rows.isEmpty else { throw BillParseError.empty }

        return BillParseResult(rows: rows,
                               refundedCount: refundedCount,
                               headerLineIndex: headerIndex)
    }

    // MARK: 日期

    private static func parseDate(_ text: String) -> Date? {
        // 2026-12-03 12:30:15 / 2026/12/03 12:30
        let formats = ["yyyy-MM-dd HH:mm:ss", "yyyy/MM/dd HH:mm:ss",
                       "yyyy-MM-dd HH:mm", "yyyy/MM/dd HH:mm",
                       "yyyy-MM-dd", "yyyy/MM/dd"]
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = TimeZone.current

        for format in formats {
            formatter.dateFormat = format
            if let date = formatter.date(from: text) { return date }
        }
        return nil
    }

    // MARK: 中性交易判定

    /// 转账 / 信用卡还款 / 零钱存取 / 理财买卖 不计入收支。
    /// 注意：收款方是「公司财务」的工资转账不能算中性，要看商品名。
    private static func isNeutral(tradeType: String, who: String, product: String) -> Bool {
        let neutralTypes = ["信用卡还款", "亲情卡", "零钱提现",
                            "零钱充值", "理财通", "买入", "卖出"]
        if neutralTypes.contains(where: { tradeType.contains($0) }) { return true }
        if who.contains("信用卡还款") { return true }

        // 纯转账：除非商品名表明是工资/劳务/报销
        if tradeType.contains("转账") {
            let salaryHints = ["工资", "薪", "奖金", "劳务", "报销"]
            if salaryHints.contains(where: { product.contains($0) || who.contains($0) }) {
                return false
            }
            return true
        }
        return false
    }

    // MARK: 分类映射

    private static func mapExpenseCategory(tradeType: String,
                                           who: String,
                                           product: String) -> String {
        let text = "\(tradeType) \(who) \(product)"

        let rules: [(String, [String])] = [
            ("e1", ["餐饮", "美团", "饿了么", "外卖", "肯德基", "麦当劳", "星巴克",
                    "瑞幸", "咖啡", "餐厅", "饭店", "奶茶", "烧烤", "火锅", "食堂"]),
            ("e2", ["地铁", "公交", "滴滴", "打车", "出租车", "高铁", "火车", "机票",
                    "航空", "加油", "停车", "ETC", "单车", "哈啰", "青桔"]),
            ("e3", ["京东", "淘宝", "天猫", "拼多多", "超市", "便利店", "商场", "购物",
                    "唯品会", "苏宁", "服饰", "优衣库", "无印"]),
            ("e4", ["电影", "游戏", "视频", "音乐", "娱乐", "剧本", "KTV", "演出",
                    "门票", "腾讯视频", "爱奇艺", "哔哩"]),
            ("e5", ["房租", "物业", "水费", "电费", "燃气", "租金", "住房", "自如"]),
            ("e6", ["医院", "药", "诊所", "挂号", "体检", "医疗", "口腔", "眼科"]),
            ("e7", ["书店", "图书", "课程", "学费", "教育", "培训", "得到"]),
            ("e8", ["红包", "礼", "喜", "寿"]),
            ("e9", ["话费", "流量", "充值", "中国移动", "中国联通", "中国电信"])
        ]

        for (id, keywords) in rules {
            if keywords.contains(where: { text.contains($0) }) { return id }
        }
        return "e10"   // 其他
    }

    private static func mapIncomeCategory(tradeType: String,
                                          who: String,
                                          product: String,
                                          note: String) -> String {
        let text = "\(tradeType) \(who) \(product)"
        if text.contains("红包") { return "i4" }
        if tradeType.contains("退款") || product.contains("退款") || product.contains("退货") {
            return "i5"
        }
        if text.contains("工资") || text.contains("薪") || text.contains("奖金") { return "i1" }
        if text.contains("理财") || text.contains("收益") || text.contains("利息") { return "i3" }
        if text.contains("兼职") || text.contains("劳务") { return "i2" }
        return "i6"
    }

    // MARK: CSV 行切分

    /// 处理引号包裹的字段（备注里可能出现逗号）
    private static func splitCSVLine(_ line: String) -> [String] {
        var fields: [String] = []
        var current = ""
        var insideQuotes = false
        var iterator = Array(line)

        var i = 0
        while i < iterator.count {
            let ch = iterator[i]
            if insideQuotes {
                if ch == "\"" {
                    if i + 1 < iterator.count && iterator[i + 1] == "\"" {
                        current.append("\"")
                        i += 1
                    } else {
                        insideQuotes = false
                    }
                } else {
                    current.append(ch)
                }
            } else {
                if ch == "\"" {
                    insideQuotes = true
                } else if ch == "," {
                    fields.append(current)
                    current = ""
                } else {
                    current.append(ch)
                }
            }
            i += 1
        }
        fields.append(current)
        return fields
    }
}

// MARK: - 导入服务

/// 导入前的预览统计（不写库）
public struct ImportPreview {
    public let totalParsed: Int
    public let toInsert: Int
    public let duplicates: Int
    public let refundedSkipped: Int
    public let expenseTotal: Int
    public let incomeTotal: Int
    public let earliest: Date?
    public let latest: Date?

    public var isEmpty: Bool { toInsert == 0 }
}

@MainActor
public enum LedgerImporter {

    public struct Outcome {
        public let inserted: Int
        public let skippedDuplicate: Int
        public let skippedRefunded: Int
        public let expenseTotal: Int
        public let incomeTotal: Int
        public let earliest: Date?
        public let latest: Date?
    }

    /// 先算一遍「会导入多少」，不落库。用于导入前给用户看确认页。
    public static func preview(_ result: BillParseResult,
                               in context: ModelContext) throws -> ImportPreview {
        let existing = try context.fetch(FetchDescriptor<LedgerRecord>())
        var seen = Set(existing.compactMap { $0.wxTransactionID })

        var toInsert = 0
        var duplicates = 0
        var refundedSkipped = 0
        var expense = 0
        var income = 0
        var dates: [Date] = []

        for row in result.rows {
            if row.refunded && row.type == .expense {
                refundedSkipped += 1
                continue
            }
            if seen.contains(row.transactionID) {
                duplicates += 1
                continue
            }
            seen.insert(row.transactionID)

            switch row.type {
            case .expense: expense += row.amountInCents
            case .income:  income  += row.amountInCents
            case .neutral: break
            }
            dates.append(row.date)
            toInsert += 1
        }

        return ImportPreview(totalParsed: result.rows.count,
                             toInsert: toInsert,
                             duplicates: duplicates,
                             refundedSkipped: refundedSkipped,
                             expenseTotal: expense,
                             incomeTotal: income,
                             earliest: dates.min(),
                             latest: dates.max())
    }

    /// 真正写入，按交易单号去重
    public static func `import`(_ result: BillParseResult,
                                into context: ModelContext) throws -> Outcome {
        // 读出已有单号
        let existing = try context.fetch(FetchDescriptor<LedgerRecord>())
        var seen = Set(existing.compactMap { $0.wxTransactionID })

        var inserted = 0
        var duplicated = 0
        var refundedSkipped = 0
        var expense = 0
        var income  = 0
        var dates: [Date] = []

        for row in result.rows {
            // 已全额退款的支出直接丢弃，不写入
            if row.refunded && row.type == .expense {
                refundedSkipped += 1
                continue
            }
            if seen.contains(row.transactionID) {
                duplicated += 1
                continue
            }
            seen.insert(row.transactionID)

            let record = LedgerRecord(
                date: row.date,
                timestamp: row.timestamp,
                type: row.type,
                categoryID: row.categoryID,
                amountInCents: row.amountInCents,
                note: row.note,
                wxTransactionID: row.transactionID,
                refunded: row.refunded
            )
            context.insert(record)

            switch row.type {
            case .expense: expense += row.amountInCents
            case .income:  income  += row.amountInCents
            case .neutral: break
            }
            dates.append(row.date)
            inserted += 1
        }

        try context.save()

        return Outcome(inserted: inserted,
                       skippedDuplicate: duplicated,
                       skippedRefunded: refundedSkipped,
                       expenseTotal: expense,
                       incomeTotal: income,
                       earliest: dates.min(),
                       latest: dates.max())
    }
}