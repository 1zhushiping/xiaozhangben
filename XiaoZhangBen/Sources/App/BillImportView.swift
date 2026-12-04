//
//  BillImportView.swift
//  小账本 —— 微信账单导入界面
//

import SwiftUI
import SwiftData
import UniformTypeIdentifiers

struct BillImportView: View {
    /// 导入完成后回调
    var onFinish: (LedgerImporter.Outcome?, String?) -> Void = { _, _ in }

    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var context

    @State private var showPicker = false
    @State private var isParsing = false
    @State private var parsed: BillParseResult?
    @State private var preview: ImportPreview?
    @State private var fileName = ""
    @State private var errorMessage: String?
    @State private var didImport = false

    private let dateFormatter: DateFormatter = {
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()

    var body: some View {
        NavigationStack {
            ZStack {
                PaperBackground()

                ScrollView {
                    VStack(alignment: .leading, spacing: 16) {
                        guideCard

                        if let errorMessage {
                            errorBanner(errorMessage)
                        }

                        if let preview, let parsed {
                            previewCard(preview, parsed: parsed)
                        }

                        pickButton

                        if let preview, preview.toInsert > 0 {
                            importButton(preview)
                        }

                        if didImport {
                            Text("导入完成。回到明细页就能看到账目。")
                                .font(.system(size: 12))
                                .foregroundStyle(Theme.mintDeep)
                                .frame(maxWidth: .infinity, alignment: .center)
                        }
                    }
                    .padding(18)
                }
            }
            .navigationTitle("从微信账单同步")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("关闭") { dismiss() }
                        .foregroundStyle(Theme.ink2)
                }
            }
            .fileImporter(
                isPresented: $showPicker,
                allowedContentTypes: [.commaSeparatedText, .plainText, .text, .data],
                allowsMultipleSelection: false
            ) { result in
                handlePick(result)
            }
        }
    }

    // MARK: 引导

    private var guideCard: some View {
        VStack(alignment: .leading, spacing: 9) {
            Text("微信 → 我 → 服务 → 钱包 → 账单")
                .font(.system(size: 12.5, weight: .semibold))
                .foregroundStyle(Theme.ink)

            VStack(alignment: .leading, spacing: 5) {
                step("1", "点右上角「···」，选「账单下载」")
                step("2", "选「用于个人对账」，选时间范围")
                step("3", "填邮箱，验证身份")
                step("4", "邮件收到压缩包，解压密码发到「微信支付」公众号")
                step("5", "解压出 CSV，回到这里导入")
            }

            DashedDivider().padding(.vertical, 4)

            Text("按交易单号去重，重复导入不会重复记账。已全额退款的支出会自动跳过。")
                .font(.system(size: 11))
                .foregroundStyle(Theme.ink3)
                .lineSpacing(4)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .fill(Theme.card)
        )
    }

    private func step(_ number: String, _ text: String) -> some View {
        HStack(alignment: .top, spacing: 7) {
            Text(number)
                .font(.system(size: 10, weight: .semibold).monospacedDigit())
                .foregroundStyle(.white)
                .frame(width: 15, height: 15)
                .background(Circle().fill(Theme.mint.opacity(0.85)))
            Text(text)
                .font(.system(size: 11.5))
                .foregroundStyle(Theme.ink2)
        }
    }

    private func errorBanner(_ message: String) -> some View {
        Text(message)
            .font(.system(size: 12.5))
            .foregroundStyle(Theme.danger)
            .padding(12)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(
                RoundedRectangle(cornerRadius: 10, style: .continuous)
                    .fill(Color(hex: 0xFBEBE8))
            )
    }

    // MARK: 预览

    private func previewCard(_ preview: ImportPreview, parsed: BillParseResult) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(fileName)
                .font(.system(size: 11))
                .foregroundStyle(Theme.ink3)
                .lineLimit(1)

            DashedDivider()

            infoLine("解析到", "\(preview.totalParsed) 笔流水")
            infoLine("可导入", "\(preview.toInsert) 笔", highlight: true)

            if preview.duplicates > 0 {
                infoLine("已存在跳过", "\(preview.duplicates) 笔")
            }
            if preview.refundedSkipped > 0 {
                infoLine("已退款跳过", "\(preview.refundedSkipped) 笔")
            }
            if preview.expenseTotal > 0 {
                infoLine("支出合计", "¥" + Money.string(cents: preview.expenseTotal))
            }
            if preview.incomeTotal > 0 {
                infoLine("收入合计", "¥" + Money.string(cents: preview.incomeTotal))
            }
            if let earliest = preview.earliest, let latest = preview.latest {
                infoLine("日期范围",
                         "\(dateFormatter.string(from: earliest)) ~ \(dateFormatter.string(from: latest))")
            }
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .fill(Theme.card)
        )
    }

    private func infoLine(_ title: String, _ value: String, highlight: Bool = false) -> some View {
        HStack {
            Text(title)
                .font(.system(size: 12.5))
                .foregroundStyle(Theme.ink2)
            Spacer()
            Text(value)
                .font(.system(size: 12.5, weight: highlight ? .semibold : .regular).monospacedDigit())
                .foregroundStyle(highlight ? Theme.mintDeep : Theme.ink)
        }
    }

    // MARK: 按钮

    private var pickButton: some View {
        Button {
            showPicker = true
        } label: {
            HStack(spacing: 8) {
                if isParsing {
                    ProgressView().tint(.white)
                }
                Text(isParsing ? "解析中…" : (parsed == nil ? "选择账单文件" : "换一个文件"))
                    .font(.system(size: 15, weight: .semibold))
            }
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 15)
            .background(
                RoundedRectangle(cornerRadius: 13, style: .continuous)
                    .fill(Theme.mint)
            )
        }
        .buttonStyle(.plain)
        .disabled(isParsing)
    }

    private func importButton(_ preview: ImportPreview) -> some View {
        Button {
            commit()
        } label: {
            Text("导入 \(preview.toInsert) 笔")
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(Theme.mintDeep)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 15)
                .background(
                    RoundedRectangle(cornerRadius: 13, style: .continuous)
                        .fill(Theme.mintLight)
                        .overlay(
                            RoundedRectangle(cornerRadius: 13, style: .continuous)
                                .strokeBorder(Theme.mint.opacity(0.5), lineWidth: 1)
                        )
                )
        }
        .buttonStyle(.plain)
    }

    // MARK: 逻辑

    private func handlePick(_ result: Result<[URL], Error>) {
        errorMessage = nil
        parsed = nil
        preview = nil
        didImport = false

        switch result {
        case .failure(let error):
            errorMessage = "打开文件失败：\(error.localizedDescription)"

        case .success(let urls):
            guard let url = urls.first else { return }
            isParsing = true
            fileName = url.lastPathComponent

            // 从「文件」App 选的文件必须走安全作用域访问
            let scoped = url.startAccessingSecurityScopedResource()
            defer { if scoped { url.stopAccessingSecurityScopedResource() } }

            do {
                let data = try Data(contentsOf: url)

                // 微信账单一般是 UTF-8（可能带 BOM），少数情况是 UTF-16
                let text: String
                if let utf8 = String(data: data, encoding: .utf8) {
                    text = utf8
                } else if let utf16 = String(data: data, encoding: .utf16) {
                    text = utf16
                } else if let gbk = String(data: data, encoding: .init(rawValue: 0x80000632)) {
                    // GB18030，部分历史账单是这种编码
                    text = gbk
                } else {
                    throw BillParseError.noHeader
                }

                let parseResult = try WeChatBillParser.parse(text: text)
                let previewResult = try LedgerImporter.preview(parseResult, in: context)

                parsed = parseResult
                preview = previewResult
            } catch {
                errorMessage = error.localizedDescription
            }

            isParsing = false
        }
    }

    private func commit() {
        guard let result = parsed else { return }
        do {
            let outcome = try LedgerImporter.import(result, into: context)
            WidgetRefresher.reload()
            didImport = true
            // 重新算一次预览，把「可导入」归零，避免重复点
            preview = try LedgerImporter.preview(result, in: context)
            onFinish(outcome, nil)
        } catch {
            errorMessage = "写入失败：\(error.localizedDescription)"
            onFinish(nil, error.localizedDescription)
        }
    }
}