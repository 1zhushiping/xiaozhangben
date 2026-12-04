//
//  WidgetBundle.swift
//  小账本 —— 小组件入口包
//
//  如果以后要加第二个小组件（比如「分类占比」），在这里追加即可。
//

import WidgetKit
import SwiftUI

@main
struct XiaoZhangBenWidgetBundle: WidgetBundle {
    var body: some Widget {
        XiaoZhangBenWidget()
    }
}