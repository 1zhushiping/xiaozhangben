(function(){
'use strict';

var KEY = 'xiaozhangben.paper.v1';
/* nosh 风格：低饱和、暖、相邻色不打架
   每个色 = [描边深色, 填充浅色]，成对使用才协调 */
var PALETTE = [
  ['#C87A38','#FDEDDF'],  /* 胡萝卜橙 */
  ['#5B87A3','#E4EFF5'],  /* 雾蓝 */
  ['#A8688A','#F5E4EC'],  /* 藕粉 */
  ['#7B6BA8','#EDE7F6'],  /* 藤紫 */
  ['#6E8B5A','#EEF3E8'],  /* 鼠尾草绿 */
  ['#B58A3C','#FBF0DC'],  /* 麦黄 */
  ['#4F9A96','#E2F1EF'],  /* 青绿 */
  ['#A0724F','#F5E8DC'],  /* 烤面包棕 */
  ['#C0685F','#FBEAE7'],  /* 陶土红 */
  ['#7D8794','#EDF0F3']   /* 灰蓝（兜底） */
];

var DEFAULT_CATS = {
  expense:[{id:'e1',name:'餐饮',icon:'🍜'},{id:'e2',name:'交通',icon:'🚇'},{id:'e3',name:'购物',icon:'🛍'},{id:'e4',name:'娱乐',icon:'🎬'},{id:'e5',name:'居住',icon:'🏠'},{id:'e6',name:'医疗',icon:'💊'},{id:'e7',name:'学习',icon:'📖'},{id:'e8',name:'人情',icon:'🎁'},{id:'e9',name:'通讯',icon:'📮'},{id:'e10',name:'其他',icon:'📌'}],
  income:[{id:'i1',name:'工资',icon:'💰'},{id:'i2',name:'兼职',icon:'💼'},{id:'i3',name:'理财',icon:'📈'},{id:'i4',name:'红包',icon:'🧧'},{id:'i5',name:'退款',icon:'↩️'},{id:'i6',name:'其他',icon:'📌'}],
  none:[{id:'n1',name:'转账',icon:'🔄'},{id:'n2',name:'信用卡',icon:'💳'},{id:'n3',name:'借贷',icon:'🤝'},{id:'n4',name:'其他',icon:'📌'}]
};
var TYPE_LABEL = {expense:'支出',income:'收入',none:'不计入'};

/* 分类图标：Lucide 线性图标（ISC + MIT 双许可，可商用）
   从 lucide-static 1.88.0 提取，stroke-width 调成 1.75 更细腻 */
var CAT_ICON_SVG = {
  e1: "<path d=\"M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2\" />\n  <path d=\"M7 2v20\" />\n  <path d=\"M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7\" />",
  e2: "<path d=\"M8 3.1V7a4 4 0 0 0 8 0V3.1\" />\n  <path d=\"m9 15-1-1\" />\n  <path d=\"m15 15 1-1\" />\n  <path d=\"M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z\" />\n  <path d=\"m8 19-2 3\" />\n  <path d=\"m16 19 2 3\" />",
  e3: "<path d=\"M16 10a4 4 0 0 1-8 0\" />\n  <path d=\"M3.103 6.034h17.794\" />\n  <path d=\"M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z\" />",
  e4: "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" />\n  <path d=\"M7 3v18\" />\n  <path d=\"M3 7.5h4\" />\n  <path d=\"M3 12h18\" />\n  <path d=\"M3 16.5h4\" />\n  <path d=\"M17 3v18\" />\n  <path d=\"M17 7.5h4\" />\n  <path d=\"M17 16.5h4\" />",
  e5: "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" />\n  <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />",
  e6: "<path d=\"m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7\" />\n  <path d=\"m8.5 8.5 7 7\" />",
  e7: "<path d=\"M12 5v16\" />\n  <path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />",
  e8: "<path d=\"M12 7v14\" />\n  <path d=\"M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8\" />\n  <path d=\"M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5\" />\n  <rect x=\"3\" y=\"7\" width=\"18\" height=\"4\" rx=\"1\" />",
  e9: "<path d=\"M2 20h.01\" />\n  <path d=\"M7 20v-4\" />\n  <path d=\"M12 20v-8\" />\n  <path d=\"M17 20V8\" />\n  <path d=\"M22 4v16\" />",
  e10: "<circle cx=\"12\" cy=\"12\" r=\"1\" />\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />",
  i1: "<path d=\"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1\" />\n  <path d=\"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4\" />",
  i2: "<path d=\"M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16\" />\n  <rect width=\"20\" height=\"14\" x=\"2\" y=\"6\" rx=\"2\" />",
  i3: "<path d=\"M16 7h6v6\" />\n  <path d=\"m22 7-8.5 8.5-5-5L2 17\" />",
  i4: "<path d=\"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7\" />\n  <rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\" />",
  i5: "<path d=\"m17 2 4 4-4 4\" />\n  <path d=\"M3 11v-1a4 4 0 0 1 4-4h14\" />\n  <path d=\"m7 22-4-4 4-4\" />\n  <path d=\"M21 13v1a4 4 0 0 1-4 4H3\" />",
  i6: "<circle cx=\"12\" cy=\"12\" r=\"1\" />\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />",
  n1: "<path d=\"M8 3 4 7l4 4\" />\n  <path d=\"M4 7h16\" />\n  <path d=\"m16 21 4-4-4-4\" />\n  <path d=\"M20 17H4\" />",
  n2: "<rect width=\"20\" height=\"14\" x=\"2\" y=\"5\" rx=\"2\" />\n  <line x1=\"2\" x2=\"22\" y1=\"10\" y2=\"10\" />\n  <path d=\"M6 14h2\" />",
  n3: "<path d=\"M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17\" />\n  <path d=\"m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9\" />\n  <path d=\"m2 16 6 6\" />\n  <circle cx=\"16\" cy=\"9\" r=\"2.9\" />\n  <circle cx=\"6\" cy=\"5\" r=\"3\" />",
  n4: "<circle cx=\"12\" cy=\"12\" r=\"1\" />\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />",
};

/* 渲染分类图标 */
function catIcon(catId, cls){
  var inner = CAT_ICON_SVG[catId];
  if(!inner) return '';
  return '<svg class="ci-svg' + (cls ? ' ' + cls : '') + '"'
    + ' viewBox="0 0 24 24" fill="none" stroke="currentColor"'
    + ' stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'
    + inner + '</svg>';
}
/* 底部标签栏图标（Lucide） */
var TAB_ICON = {
  tabDetail: "<path d=\"M3 5h.01\" />\n  <path d=\"M3 12h.01\" />\n  <path d=\"M3 19h.01\" />\n  <path d=\"M8 5h13\" />\n  <path d=\"M8 12h13\" />\n  <path d=\"M8 19h13\" />",
  tabChart: "<path d=\"M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z\" />\n  <path d=\"M21.21 15.89A10 10 0 1 1 8 2.83\" />",
  tabAdd: "<path d=\"M5 12h14\" />\n  <path d=\"M12 5v14\" />",
  tabMine: "<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\" />\n  <circle cx=\"12\" cy=\"7\" r=\"4\" />",
};

function tabIcon(key){
  var inner = TAB_ICON[key];
  if(!inner) return '';
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"'
    + ' stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'
    + inner + '</svg>';
}


/* 设置项图标（同样来自 Lucide） */
var SET_ICON_SVG = {
  setBudget: "<circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <circle cx=\"12\" cy=\"12\" r=\"6\" />\n  <circle cx=\"12\" cy=\"12\" r=\"2\" />",
  setCats: "<path d=\"M13.172 2a2 2 0 0 1 1.414.586l6.71 6.71a2.4 2.4 0 0 1 0 3.408l-4.592 4.592a2.4 2.4 0 0 1-3.408 0l-6.71-6.71A2 2 0 0 1 6 9.172V3a1 1 0 0 1 1-1z\" />\n  <path d=\"M2 7v6.172a2 2 0 0 0 .586 1.414l6.71 6.71a2.4 2.4 0 0 0 3.191.193\" />\n  <circle cx=\"10.5\" cy=\"6.5\" r=\".5\" fill=\"currentColor\" />",
  setAi: "<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\" />\n  <path d=\"M20 2v4\" />\n  <path d=\"M22 4h-4\" />\n  <circle cx=\"4\" cy=\"20\" r=\"2\" />",
  importWx: "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" />\n  <path d=\"M21 3v5h-5\" />\n  <path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" />\n  <path d=\"M8 16H3v5\" />",
  exportCsv: "<path d=\"M12 3v12\" />\n  <path d=\"m17 8-5-5-5 5\" />\n  <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />",
  clearAll: "<path d=\"M10 11v6\" />\n  <path d=\"M14 11v6\" />\n  <path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\" />\n  <path d=\"M3 6h18\" />\n  <path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\" />",
  storage: "<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\" />\n  <path d=\"M7 11V7a5 5 0 0 1 10 0v4\" />",
  about: "<path d=\"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z\" />\n  <path d=\"M12 22V12\" />\n  <polyline points=\"3.29 7 12 12 20.71 7\" />\n  <path d=\"m7.5 4.27 9 5.15\" />",
};

function setIcon(key){
  var inner = SET_ICON_SVG[key];
  if(!inner) return '';
  return '<svg class="mi-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"'
    + ' stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'
    + inner + '</svg>';
}


var S = { records:[], cats:JSON.parse(JSON.stringify(DEFAULT_CATS)), budget:0, learned:{} };
var UI = { tab:'detail', chartType:'expense', cursorMonth:'', view:'list', calSel:'' };

function pad(n){ return n<10?'0'+n:''+n; }
function todayStr(){ var d=new Date(); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
function monthOf(s){ return s.slice(0,7); }
function curMonth(){ return monthOf(todayStr()); }

function load(){
  try{
    var raw = localStorage.getItem(KEY);
    if(raw){
      var o = JSON.parse(raw);
      if(o && Array.isArray(o.records)){
        S.records = o.records; if(o.cats) S.cats = o.cats; S.budget = o.budget||0;
        /* 学习记忆：用户手动改过的分类，务必一起读回来 */
        if(o.learned && typeof o.learned === 'object') S.learned = o.learned;
      }
    }
  }catch(e){}
  if(!S.cats || !S.cats.expense) S.cats = JSON.parse(JSON.stringify(DEFAULT_CATS));
  if(!S.learned) S.learned = {};
  UI.cursorMonth = curMonth();
}
function save(){
  try{
    localStorage.setItem(KEY, JSON.stringify({
      records:S.records, cats:S.cats, budget:S.budget,
      learned:S.learned || {}
    }));
  }catch(e){ toast('保存失败'); }
}

function fmt(c){
  var neg=c<0, v=Math.abs(c);
  var i=Math.floor(v/100), d=v%100;
  return (neg?'-':'')+String(i).replace(/\B(?=(\d{3})+(?!\d))/g,',')+'.'+pad(d);
}
function fmtShort(c){
  var y=c/100;
  if(y>=10000) return (y/10000).toFixed(1).replace(/\.0$/,'')+'万';
  if(y>=1000) return (y/1000).toFixed(1).replace(/\.0$/,'')+'k';
  return String(Math.round(y));
}
function catById(t,id){ var a=S.cats[t]||[]; for(var i=0;i<a.length;i++) if(a[i].id===id) return a[i]; return {id:id,name:'已删除',icon:'❓'}; }
function catIdx(t,id){ var a=S.cats[t]||[]; for(var i=0;i<a.length;i++) if(a[i].id===id) return i; return 0; }
function catPal(t,id){ return PALETTE[catIdx(t,id)%PALETTE.length]; }
function catColor(t,id){ return catPal(t,id)[0]; }   /* 描边/条形深色 */
function catBg(t,id){ return catPal(t,id)[1]; }      /* 图标底浅色 */
function esc(s){ return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function weekday(ds){ var p=ds.split('-'); var d=new Date(+p[0],+p[1]-1,+p[2]); return '星期'+'日一二三四五六'.charAt(d.getDay()); }
function dayLabel(ds){
  var t=todayStr(); if(ds===t) return '今天';
  var y=new Date(); y.setDate(y.getDate()-1);
  var ys=y.getFullYear()+'-'+pad(y.getMonth()+1)+'-'+pad(y.getDate());
  if(ds===ys) return '昨天';
  var p=ds.split('-'); return (+p[1])+'月'+(+p[2])+'日';
}
function monthLabel(ym){ var p=ym.split('-'); return (+p[0])+'年'+(+p[1])+'月'; }
function monthAdd(ym,n){ var p=ym.split('-'); var d=new Date(+p[0],(+p[1])-1+n,1); return d.getFullYear()+'-'+pad(d.getMonth()+1); }
function recordsOfMonth(ym){ return S.records.filter(function(r){ return monthOf(r.date)===ym; }); }
function sumBy(a,t){ var s=0; for(var i=0;i<a.length;i++) if(a[i].type===t) s+=a[i].amount; return s; }
function groupByDay(recs){
  var map={},order=[];
  recs.forEach(function(r){ if(!map[r.date]){map[r.date]=[];order.push(r.date);} map[r.date].push(r); });
  order.sort(function(a,b){ return a<b?1:-1; });
  order.forEach(function(d){ map[d].sort(function(a,b){ return b.ts-a.ts; }); });
  return order.map(function(d){ return {date:d,items:map[d]}; });
}
function amountSplit(c){
  var s = fmt(c).split('.');
  return {i:s[0], f:s[1]};
}

/* ---------- 明细 ---------- */
function renderDetail(){
  var ym=UI.cursorMonth, recs=recordsOfMonth(ym);
  var exp=sumBy(recs,'expense'), inc=sumBy(recs,'income');
  var net=inc-exp;   /* 净收支：正数=有结余，负数=花超了 */
  var A=amountSplit(exp);
  var html='<div class="overview"><div class="paper-card amt-card"><div class="tape"></div>'
    + '<div class="amt-top"><span class="dot"></span><span class="lb">'+monthLabel(ym)+' 总支出</span></div>'
    + '<div class="amt-num"><span class="cur">¥</span><span class="i">'+A.i+'</span><span class="f">.'+A.f+'</span></div>'
    + '<div class="amt-stats">'
    +   '<div class="st"><div class="k">本月收入</div><div class="v up">¥'+fmt(inc)+'</div></div>'
    /* 净收支：绿=有结余，红=花超了，零=不标色 */
    +   '<div class="st"><div class="k">净收支</div><div class="v '+(net>0?'up':(net<0?'down':''))+'">'
    +     (net>0?'+':'')+'¥'+fmt(net)+'</div></div>'
    +   '<div class="st"><div class="k">记账笔数</div><div class="v">'+recs.length+' 笔</div></div>'
    + '</div>';
  if(S.budget>0){
    var pct=Math.min(100,Math.round(exp/S.budget*100));
    var left=S.budget-exp;
    html+='<div class="bud"><div class="bud-top"><span class="l">预算 <b>¥'+fmt(S.budget)+'</b>　已用 '+Math.round(exp/S.budget*100)+'%</span>'
       +  '<span class="r'+(left<0?' over':'')+'">'+(left>=0?'还剩 ¥'+fmt(left):'超支 ¥'+fmt(-left))+'</span></div>'
       +  '<div class="track"><div class="fill'+(pct>=90?' warn':'')+'" style="width:'+pct+'%"></div></div></div>';
  }
  html+='</div></div>';

  if(!recs.length){
    html+='<div class="empty"><div class="art">📜</div><h3>这张纸还是空的</h3>'
      + '<p>点下面的「+」记下第一笔<br>或者先看看排好版的样子</p>'
      + '<div class="demo" id="loadDemo">导入示例数据</div></div>';
  }else if(UI.view === 'cal'){
    /* ============ 月历视图 ============
       每天一格，格子里显示当天支出或收入，点了展开当天明细。
       格子上方那条色带的深浅 = 当天花费相对本月单日最高的强度。 */
    html += renderCalendar(ym, recs);
  }else{
    groupByDay(recs).forEach(function(g){
      var de=sumBy(g.items,'expense'), di=sumBy(g.items,'income'), arr=[];
      if(de) arr.push('支出 '+fmt(de));
      if(di) arr.push('收入 '+fmt(di));
      html+='<div class="daygroup"><div class="dayhead"><div class="d"><b>'+dayLabel(g.date)+'</b>'+weekday(g.date)+'</div>'
         +  '<div class="dt">'+arr.join('　')+'</div></div><div class="rows">';
      g.items.forEach(function(r){
        var c=catById(r.type,r.catId);
        var sign = r.type==='expense' ? '-' : (r.type==='income' ? '+' : '');
        var cls = r.type==='expense' ? '' : (r.type==='income' ? ' inc' : ' non');
        html+='<div class="row" data-id="'+r.id+'">'
          + '<div class="ico" style="background:'+catBg(r.type,r.catId)+';color:'+catColor(r.type,r.catId)+'">'+catIcon(r.catId)+'</div>'
          + '<div class="rmain"><div class="rname">'+esc(c.name)+'</div>'
          + '<div class="rnote">'+(r.note?esc(r.note):(r.type==='none'?'不计入收支':'&nbsp;'))+'</div></div>'
          + '<div class="ramt'+cls+'">'+sign+'¥'+fmt(r.amount)+'</div></div>';
      });
      html+='</div></div>';
    });
    html+='<div class="tip">共 '+recs.length+' 笔　·　长按一行可以快速删除</div>';
  }
  document.getElementById('scroller').innerHTML=html;
  var d=document.getElementById('loadDemo'); if(d) d.onclick=loadDemo;
  bindCalendar(ym, recs);
}

/* 月历格子里的金额：去掉小数点，带 ¥ 前缀。
   格子太小（约 42px 宽），完整显示「¥1,326.99」会溢出，
   所以只显示整数部分；过万用「1.2万」，过千用「1.2k」。 */
function calAmt(c){
  var yuan = Math.round(c / 100);
  if(yuan >= 10000) return '¥' + (yuan/10000).toFixed(1) + '万';
  if(yuan >= 1000) return '¥' + (yuan/1000).toFixed(1) + 'k';
  return '¥' + yuan;
}

/* 月历：7 列网格，第一行是星期表头，中间填充空白对齐 */
function renderCalendar(ym, recs){
  var p = ym.split('-');
  var year = +p[0], mon = +p[1];
  var daysInMonth = new Date(year, mon, 0).getDate();
  var firstDay = new Date(year, mon-1, 1).getDay();  /* 0=周日 */

  /* 按天汇总 */
  var byDay = {};
  recs.forEach(function(r){
    if(!byDay[r.date]) byDay[r.date] = {e:0, i:0, n:0};
    if(r.type === 'expense') byDay[r.date].e += r.amount;
    else if(r.type === 'income') byDay[r.date].i += r.amount;
    else byDay[r.date].n += r.amount;
  });

  /* 找出单日最高支出，用于色带强度 */
  var maxE = 1;
  Object.keys(byDay).forEach(function(k){ if(byDay[k].e > maxE) maxE = byDay[k].e; });

  var today = todayStr();
  var h = '<div class="cal-wrap">'
    + '<div class="cal-week"><span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span></div>'
    + '<div class="cal-grid">';

  /* 月初前的空白格 */
  for(var b = 0; b < firstDay; b++){
    h += '<div class="cal-cell empty"></div>';
  }

  for(var d = 1; d <= daysInMonth; d++){
    var ds = year + '-' + pad(mon) + '-' + pad(d);
    var v = byDay[ds];
    var isToday = (ds === today);
    var cls = 'cal-cell';
    if(isToday) cls += ' today';
    if(v) cls += ' has';

    h += '<div class="' + cls + '" data-day="' + ds + '">';

    /* 色带：有支出才显示，深浅按占单日最高的比例 */
    if(v && v.e > 0){
      var ratio = v.e / maxE;
      var alpha = 0.18 + ratio * 0.62;   /* 0.18~0.8，最少也看得见 */
      h += '<div class="heat" style="background:rgba(217,116,95,' + alpha.toFixed(2) + ')"></div>';
    }

    h += '<div class="dnum">' + d + '</div>';

    /* 金额：优先显示支出，没支出才显示收入 */
    if(v && v.e > 0){
      h += '<div class="damt e">' + calAmt(v.e) + '</div>';
    }else if(v && v.i > 0){
      h += '<div class="damt i">+' + calAmt(v.i) + '</div>';
    }
    h += '</div>';
  }
  h += '</div></div>';

  /* 图例 */
  h += '<div class="cal-legend">'
    + '<span><i style="background:rgba(217,116,95,.75)"></i>支出（越深花越多）</span>'
    + '<span><i style="background:var(--mint-d)"></i>收入</span>'
    + '</div>';

  /* 选中那天的明细 */
  var sel = UI.calSel;
  if(sel && sel.indexOf(ym) === 0){
    var dayRecs = recs.filter(function(r){ return r.date === sel; });
    if(dayRecs.length){
      h += '<div class="cal-detail"><div class="rows">';
      h += '<div class="dayhead" style="padding:8px 4px 9px"><div class="d"><b>' + dayLabel(sel) + '</b>' + weekday(sel) + '</div>';
      var de = sumBy(dayRecs,'expense'), di2 = sumBy(dayRecs,'income');
      var arr2 = [];
      if(de) arr2.push('支出 ' + fmt(de));
      if(di2) arr2.push('收入 ' + fmt(di2));
      h += '<div class="dt">' + arr2.join('　') + '</div></div>';
      dayRecs.forEach(function(r){
        var c = catById(r.type, r.catId);
        var sign = r.type==='expense' ? '-' : (r.type==='income' ? '+' : '');
        var cls2 = r.type==='expense' ? '' : (r.type==='income' ? ' inc' : ' non');
        h += '<div class="row" data-id="' + r.id + '">'
          + '<div class="ico" style="background:' + catBg(r.type,r.catId) + ';color:' + catColor(r.type,r.catId) + '">' + catIcon(r.catId) + '</div>'
          + '<div class="rmain"><div class="rname">' + esc(c.name) + '</div>'
          + '<div class="rnote">' + (r.note ? esc(r.note) : (r.type==='none' ? '不计入收支' : '&nbsp;')) + '</div></div>'
          + '<div class="ramt' + cls2 + '">' + sign + '¥' + fmt(r.amount) + '</div></div>';
      });
      h += '</div></div>';
    }
  }else{
    h += '<div class="cal-empty"><p>点某一天的格子<br>看那天花了什么</p></div>';
  }
  return h;
}

/* 月历点击：选中某天 */
function bindCalendar(ym, recs){
  if(UI.view !== 'cal') return;
  Array.prototype.forEach.call(document.querySelectorAll('.cal-cell[data-day]'), function(el){
    el.onclick = function(){
      var ds = el.getAttribute('data-day');
      UI.calSel = (UI.calSel === ds) ? '' : ds;   /* 再点一次收起 */
      render();
    };
  });
}

/* ---------- 图表 ---------- */
function renderChart(){
  var ym=UI.cursorMonth, t=UI.chartType;
  var list=recordsOfMonth(ym).filter(function(r){ return r.type===t; });
  var total=list.reduce(function(a,b){ return a+b.amount; },0);
  var html='<div class="seg">'
    + '<div data-ct="expense" class="'+(t==='expense'?'on':'')+'">支出</div>'
    + '<div data-ct="income" class="'+(t==='income'?'on':'')+'">收入</div>'
    + '<div data-ct="none" class="'+(t==='none'?'on':'')+'">不计入</div></div>';

  if(!list.length){
    document.getElementById('scroller').innerHTML=html
      + '<div class="empty"><div class="art">📊</div><h3>'+monthLabel(ym)+' 没有'+TYPE_LABEL[t]+'</h3><p>记几笔之后，这里会长出环图和排行。</p></div>';
    bindSeg(); return;
  }

  var agg={},order=[];
  list.forEach(function(r){ if(!agg[r.catId]){agg[r.catId]=0;order.push(r.catId);} agg[r.catId]+=r.amount; });

  /* 临时排除某些分类：点图例可以排除/恢复，只看日常消费时很有用
     （比如房租占一半，排除掉才看得清其他开销） */
  if(!UI.excluded) UI.excluded = {};
  var excluded = UI.excluded[t] || {};
  var origTotal = total;                       /* 排除前的总额，用于显示「已排除」提示 */
  var visibleOrder = order.filter(function(id){ return !excluded[id]; });
  var visibleTotal = 0;
  visibleOrder.forEach(function(id){ visibleTotal += agg[id]; });

  /* 全被排除了就退回显示全部，避免出现空图 */
  if(visibleOrder.length === 0){
    UI.excluded[t] = {};
    excluded = {};
    visibleOrder = order.slice();
    visibleTotal = total;
  }
  var shownTotal = visibleTotal;

  order.sort(function(a,b){ return agg[b]-agg[a]; });
  visibleOrder.sort(function(a,b){ return agg[b]-agg[a]; });

  var R=54, C=2*Math.PI*R, acc=0, segs='';
  visibleOrder.forEach(function(id){
    var len=(agg[id]/shownTotal)*C, col=catColor(t,id);
    segs+='<circle cx="79" cy="79" r="'+R+'" fill="none" stroke="'+col+'" stroke-width="18" '
      + 'stroke-dasharray="'+Math.max(len-2.4,0.6)+' '+(C-len+2.4)+'" stroke-dashoffset="'+(-acc)+'" '
      + 'transform="rotate(-90 79 79)"></circle>';
    acc+=len;
  });

  var hasExcluded = order.some(function(id){ return excluded[id]; });
  html+='<div class="card paper-card"><div class="chart-wrap"><div class="donut">'
    + '<svg width="158" height="158" viewBox="0 0 158 158">'
    + '<circle cx="79" cy="79" r="'+R+'" fill="none" stroke="#F0E7D5" stroke-width="18"></circle>'
    + segs + '</svg>'
    + '<div class="donut-c"><div class="l">'+TYPE_LABEL[t]+'合计</div>'
    + '<div class="v">¥'+fmt(shownTotal)+'</div>'
    + '</div></div>'
    + '<div class="legend">';
  /* 图例全部可点（不只前 5 个），点了就排除 */
  order.forEach(function(id){
    var isOff = !!excluded[id];
    html+='<div class="lg lg-tap'+(isOff?' off':'')+'" data-cat="'+id+'">'
      + '<i style="background:'+(isOff?'#DDD2BF':catColor(t,id))+'"></i>'
      + '<span>'+esc(catById(t,id).name)+'</span>'
      + '<b>'+(isOff?'已排除':Math.round(agg[id]/shownTotal*100)+'%')+'</b></div>';
  });
  html+='</div></div>'
    + (hasExcluded
        ? '<div class="excl-tip" style="text-align:center;font-size:10px;color:var(--ink3);padding:0 18px 10px">'
          + '已排除 ' + order.filter(function(id){return excluded[id];}).length + ' 类'
          + '（原 ¥' + fmt(origTotal) + '）· 点图例可恢复</div>'
        : '')
    + '</div>';

  html+='<div class="card paper-card"><div class="card-t"><h4>分类排行</h4><span>共 '+list.length+' 笔</span></div><div class="rank">';
  var topAmount = agg[visibleOrder[0]] || 1;
  visibleOrder.forEach(function(id){
    var c=catById(t,id), col=catColor(t,id);
    var pct=Math.round(agg[id]/shownTotal*100);
    var barW=Math.max(4, Math.round(agg[id]/topAmount*100));
    html+='<div class="rank-row"><div class="ico" style="background:'+catBg(t,id)+';color:'+catColor(t,id)+'">'+catIcon(id)+'</div>'
      + '<div class="bar-wrap"><div class="bar-top"><div><span class="n">'+esc(c.name)+'</span><span class="p">'+pct+'%</span></div>'
      + '<span class="a">¥'+fmt(agg[id])+'</span></div>'
      + '<div class="bar-bg"><div class="bar-fg" style="width:'+barW+'%;background:'+col+'"></div></div></div></div>';
  });
  html+='</div></div>';

  var months=[]; for(var i=5;i>=0;i--) months.push(monthAdd(ym,-i));
  var vals=months.map(function(m){ return sumBy(recordsOfMonth(m),'expense'); });
  var maxV=Math.max.apply(null,vals.concat([1]));
  html+='<div class="card paper-card" style="margin-bottom:22px"><div class="card-t"><h4>近六个月支出</h4>'
    + '<span>最高 ¥'+fmt(maxV)+'</span></div><div class="trend">';
  months.forEach(function(m,i){
    var h=Math.max(5,Math.round(vals[i]/maxV*94));
    /* 6 个标签在窄屏会挤，隔一个显示 */
    var lb = (i % 2 === 0 || m === ym) ? (+m.split('-')[1])+'月' : '';
    html+='<div class="tcol"><div class="tv">'+(vals[i]?fmtShort(vals[i]):'')+'</div>'
      + '<div class="tbar'+(m===ym?' now':'')+'" style="height:'+h+'px"></div>'
      + '<div class="tl">'+lb+'</div></div>';
  });
  html+='</div></div>';

  document.getElementById('scroller').innerHTML=html;
  bindSeg();
}
function bindSeg(){
  Array.prototype.forEach.call(document.querySelectorAll('[data-ct]'),function(el){
    el.onclick=function(){ UI.chartType=el.getAttribute('data-ct'); renderChart(); };
  });

  /* 图例点击：临时排除/恢复该分类 */
  Array.prototype.forEach.call(document.querySelectorAll('.lg-tap'),function(el){
    el.onclick=function(){
      var t = UI.chartType;   /* 与 renderChart 里的取值方式保持一致 */
      var id = el.getAttribute('data-cat');
      if(!UI.excluded) UI.excluded = {};
      if(!UI.excluded[t]) UI.excluded[t] = {};
      if(UI.excluded[t][id]) delete UI.excluded[t][id];
      else UI.excluded[t][id] = 1;
      renderChart();
    };
  });
}

/* ---------- 我的 ---------- */
function renderMine(){
  var total=S.records.length;

  /* 本月小结：三块数字，一眼看清 */
  var ym=curMonth();
  var mRecs=recordsOfMonth(ym);
  var mExp=sumBy(mRecs,'expense');
  var mInc=sumBy(mRecs,'income');
  var days=new Set(mRecs.filter(function(r){return r.type==='expense';}).map(function(r){return r.date;})).size;
  var avg = days>0 ? Math.round(mExp/days) : 0;
  var left = S.budget>0 ? S.budget-mExp : 0;

  var html='<div class="mine-sum paper-card"><div class="ms-row">'
    + '<div class="ms-i"><div class="k">本月支出</div><div class="v">¥'+fmt(mExp)+'</div></div>'
    + '<div class="ms-i"><div class="k">本月收入</div><div class="v" style="color:var(--mint-d)">¥'+fmt(mInc)+'</div></div>'
    + '<div class="ms-i"><div class="k">日均</div><div class="v">¥'+fmt(avg)+'</div></div>'
    + '</div>'
    + (S.budget>0
        ? '<div class="ms-bud"><div class="tx"><span>预算剩余</span><span class="'+(left<0?'over':'')+'">'
          + (left<0?'超支 ¥'+fmt(-left):'¥'+fmt(left)) + '</span></div>'
          + '<div class="track"><div class="fill'+(mExp/S.budget>0.9?' warn':'')+'" style="width:'
          + Math.min(100,Math.round(mExp/S.budget*100))+'%"></div></div></div>'
        : '')
    + '</div>';

  html+='<div class="mine-list paper-card">'
    + '<div class="mi" id="setBudget"><div class="mic">'+setIcon('setBudget')+'</div><div class="mit">本月预算</div>'
    + '<div class="miv">'+(S.budget>0?'¥'+fmt(S.budget):'未设置')+'</div><div class="arw">›</div></div>'
    + '<div class="mi" id="setCats"><div class="mic">'+setIcon('setCats')+'</div><div class="mit">分类管理</div>'
    + '<div class="miv">'+(S.cats.expense.length+S.cats.income.length+S.cats.none.length)+' 个</div><div class="arw">›</div></div>'
    + '<div class="mi" id="setAi"><div class="mic" style="background:#EAF1FB;color:#5B7FC7">'+setIcon('setAi')+'</div><div class="mit">AI 智能分类</div>'
    + '<div class="miv">'+(AI_CFG.enabled && AI_CFG.key ? '已开启' : '未开启')+'</div><div class="arw">›</div></div>'
    + '</div>';

  html+='<div class="mine-list paper-card" style="margin-top:16px">'
    + '<div class="mi" id="importWx"><div class="mic" style="background:#E9F7F0">'+setIcon('importWx')+'</div>'
    + '<div class="mit">从账单同步</div><div class="miv">微信 / 支付宝</div><div class="arw">›</div></div>'
    + '<div class="mi" id="exportCsv"><div class="mic">'+setIcon('exportCsv')+'</div><div class="mit">导出 CSV</div>'
    + '<div class="miv">'+total+' 笔</div><div class="arw">›</div></div>'
    + '<div class="mi" id="clearAll"><div class="mic" style="background:#FBEBE8;color:#D9745F">'+setIcon('clearAll')+'</div>'
    + '<div class="mit" style="color:var(--red)">清空所有数据</div><div class="arw">›</div></div>'
    + '</div>';

  html+='<div class="mine-list paper-card">'
    + '<div class="mi"><div class="mic">'+setIcon('storage')+'</div><div class="mit">数据存储</div><div class="miv">仅本机</div></div>'
    + '<div class="mi" id="viewDesigns"><div class="mic">'+setIcon('about')+'</div><div class="mit">看看新版配色</div><div class="miv">预览 →</div></div>'
    + '<div class="mi"><div class="mic">'+setIcon('about')+'</div><div class="mit">小账本</div><div class="miv">v1.0</div></div>'
    + '</div>';

  html+='<div class="tip">所有账目只留在这台设备的本地存储里，<br>不上传、不联网。</div>';

  var sc=document.getElementById('scroller');
  sc.innerHTML=html;
  document.getElementById('setBudget').onclick=editBudget;
  document.getElementById('setCats').onclick=openCats;
  document.getElementById('setAi').onclick=openAiSettings;
  document.getElementById('importWx').onclick=openImport;
  document.getElementById('exportCsv').onclick=exportCsv;
  document.getElementById('clearAll').onclick=clearAll;
  /* 配色预览入口（临时保留，定稿后可删） */
  var vd=document.getElementById('viewDesigns');
  if(vd) vd.onclick=function(){ location.href='preview/nosh.html'; };
}

var topbar=document.getElementById('topbar');
function render(){
  var show=(UI.tab==='detail'||UI.tab==='chart');
  topbar.style.display=show?'block':'none';
  document.getElementById('mLabel').innerHTML=monthLabel(UI.cursorMonth);
  document.getElementById('mNext').className='arrow'+(monthAdd(UI.cursorMonth,1)>curMonth()?' dim':'');
  Array.prototype.forEach.call(document.querySelectorAll('.tb[data-tab]'),function(el){
    el.classList.toggle('on',el.getAttribute('data-tab')===UI.tab);
  });
  document.getElementById('scroller').scrollTop=0;
  if(UI.tab==='detail') renderDetail();
  else if(UI.tab==='chart') renderChart();
  else renderMine();
}

document.getElementById('mPrev').onclick=function(){ UI.cursorMonth=monthAdd(UI.cursorMonth,-1); render(); };

/* 视图切换：列表 ⇄ 月历 */
Array.prototype.forEach.call(document.querySelectorAll('.view-tog div'), function(el){
  el.onclick = function(){
    UI.view = el.getAttribute('data-v');
    UI.calSel = '';                      /* 切视图时清掉选中 */
    Array.prototype.forEach.call(document.querySelectorAll('.view-tog div'), function(x){
      x.classList.toggle('on', x.getAttribute('data-v') === UI.view);
    });
    if(UI.tab !== 'detail'){ UI.tab = 'detail'; }
    render();
  };
});
document.getElementById('mNext').onclick=function(){ var n=monthAdd(UI.cursorMonth,1); if(n>curMonth()) return; UI.cursorMonth=n; render(); };

/* 底部标签栏图标：用 SVG，替换掉 emoji（跨平台一致） */
(function(){
  var map = { detail:'tabDetail', chart:'tabChart', mine:'tabMine' };
  Array.prototype.forEach.call(document.querySelectorAll('.tb[data-tab]'),function(el){
    var key = map[el.getAttribute('data-tab')];
    var i = el.querySelector('.i');
    if(i && key) i.innerHTML = tabIcon(key);
  });
  var addI = document.querySelector('.tb.add .i');
  if(addI) addI.innerHTML = tabIcon('tabAdd');
})();

Array.prototype.forEach.call(document.querySelectorAll('.tb[data-tab]'),function(el){
  el.onclick=function(){ UI.tab=el.getAttribute('data-tab'); render(); };
});

/* 明细点击 / 长按 */
document.getElementById('scroller').addEventListener('click',function(e){
  var row=e.target.closest?e.target.closest('.row'):null; if(!row) return;
  var id=row.getAttribute('data-id');
  var rec=S.records.filter(function(r){return r.id===id;})[0];
  if(rec) openSheet(rec);
});
var lpTimer=null,lpFired=false;
document.getElementById('scroller').addEventListener('touchstart',function(e){
  var row=e.target.closest?e.target.closest('.row'):null; if(!row) return;
  lpFired=false;
  lpTimer=setTimeout(function(){
    lpFired=true;
    var id=row.getAttribute('data-id');
    askConfirm('删除这笔记录？','删除后无法恢复。','删除').then(function(ok){
      if(!ok) return;
      S.records=S.records.filter(function(r){return r.id!==id;});
      save(); render(); toast('已删除');
    });
  },620);
},{passive:true});
document.getElementById('scroller').addEventListener('touchend',function(){ clearTimeout(lpTimer); });
document.getElementById('scroller').addEventListener('touchmove',function(){ clearTimeout(lpTimer); });
document.getElementById('scroller').addEventListener('click',function(e){
  if(lpFired){ e.stopPropagation(); lpFired=false; }
},true);

/* 记账面板 */
var sheet=document.getElementById('sheet'), mask=document.getElementById('mask');
var E={type:'expense',catId:null,buf:'0',note:'',date:todayStr(),editId:null};
function amountOK(){ return parseFloat(E.buf)>0; }
function refreshAmount(){
  var v=document.getElementById('amtView');
  v.textContent = E.buf===''?'0.00':E.buf;
  v.classList.toggle('ph',!(parseFloat(E.buf)>0));
  document.querySelector('.kp.ok').classList.toggle('dim',!amountOK());
}
function refreshCats(){
  var box=document.getElementById('cats'), arr=S.cats[E.type]||[];
  if(!arr.length) E.catId=null;
  if(!E.catId && arr.length) E.catId=arr[0].id;
  box.innerHTML=arr.map(function(c,i){
    var on=c.id===E.catId?' on':'';
    return '<div class="cat'+on+'" data-cid="'+c.id+'"><div class="ci" style="color:'+catColor(E.type,c.id)+'">'+catIcon(c.id)+'</div><div class="cn">'+esc(c.name)+'</div></div>';
  }).join('');
  Array.prototype.forEach.call(box.querySelectorAll('.cat'),function(el){
    el.onclick=function(){ E.catId=el.getAttribute('data-cid'); refreshCats(); };
  });
}
function refreshDate(){ document.getElementById('dateLabel').textContent=dayLabel(E.date); }
function refreshType(){
  Array.prototype.forEach.call(document.querySelectorAll('#typeSeg div'),function(el){
    el.classList.toggle('on',el.getAttribute('data-t')===E.type);
  });
}
function openSheet(rec){
  if(rec){
    E.type=rec.type; E.catId=rec.catId; E.note=rec.note||''; E.date=rec.date; E.editId=rec.id;
    E.buf=(rec.amount/100).toFixed(2);
    document.getElementById('sheetDel').style.visibility='visible';
  }else{
    E.type='expense'; E.catId=null; E.buf='0'; E.note=''; E.date=todayStr(); E.editId=null;
    document.getElementById('sheetDel').style.visibility='hidden';
  }
  document.getElementById('noteInput').value=E.note;
  document.getElementById('dateInput').value=E.date;
  refreshType(); refreshCats(); refreshAmount(); refreshDate();
  mask.classList.add('open'); sheet.classList.add('open');
  pushUiState();   /* 安卓返回键能关掉它，而不是退出 App */
}
function closeSheet(){
  var wasOpen = sheet.classList.contains('open');
  mask.classList.remove('open'); sheet.classList.remove('open');
  if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
  if(wasOpen) popUiStateSilently();
}
document.getElementById('btnAdd').onclick=function(){ openSheet(null); };
document.getElementById('sheetClose').onclick=closeSheet;
mask.onclick=closeSheet;
Array.prototype.forEach.call(document.querySelectorAll('#typeSeg div'),function(el){
  el.onclick=function(){
    var t=el.getAttribute('data-t'); if(t===E.type) return;
    E.type=t; E.catId=null; refreshType(); refreshCats();
  };
});
document.getElementById('noteInput').addEventListener('input',function(e){ E.note=e.target.value; });
document.getElementById('dateInput').addEventListener('change',function(e){
  if(e.target.value){ E.date=e.target.value; refreshDate(); }
});
document.getElementById('dateChip').onclick=function(){
  var inp=document.getElementById('dateInput');
  if(inp.showPicker){ try{ inp.showPicker(); }catch(err){ inp.click(); } } else inp.click();
};
document.getElementById('keypad').addEventListener('click',function(e){
  var k=e.target.getAttribute&&e.target.getAttribute('data-k'); if(!k) return;
  if(k==='del'){
    if(E.buf==='0'||E.buf==='') return;
    E.buf=E.buf.slice(0,-1); if(E.buf===''||E.buf==='-') E.buf='0';
    refreshAmount(); return;
  }
  if(k==='.'){ if(E.buf.indexOf('.')===-1) E.buf+='.'; refreshAmount(); return; }
  if(k==='ok'||k==='save'){
    if(!amountOK()){ toast('请输入金额'); return; }
    var wasEdit=!!E.editId;
    commitRecord();
    if(k==='ok'){ closeSheet(); UI.tab='detail'; render(); }
    else { E.buf='0'; E.note=''; document.getElementById('noteInput').value=''; refreshAmount(); }
    toast(wasEdit?'已保存修改':'记好啦');
    return;
  }
  var parts=E.buf.split('.');
  if(parts.length>1 && parts[1].length>=2) return;
  if(parts.length===1 && parts[0].replace('-','').length>=7) return;
  E.buf = E.buf==='0' ? k : E.buf+k;
  refreshAmount();
});
function commitRecord(){
  var cents=Math.round(parseFloat(E.buf)*100);
  if(E.editId){
    var r=S.records.filter(function(x){return x.id===E.editId;})[0];
    if(r){
      /* 分类被改动 → 记住这个商户，下次自动套用 */
      if(r.catId !== E.catId && r.raw){
        var merchant = r.raw.who || r.note || '';
        if(merchant){
          learnCategory(merchant, E.type, E.catId);
        }
      }
      r.type=E.type; r.catId=E.catId; r.amount=cents; r.note=E.note; r.date=E.date;
    }
  }else{
    S.records.push({id:'r'+Date.now()+Math.floor(Math.random()*1000),type:E.type,catId:E.catId,amount:cents,note:E.note,date:E.date,ts:Date.now()});
    UI.cursorMonth=monthOf(E.date);
  }
  save();
}
document.getElementById('sheetDel').onclick=function(){
  if(!E.editId) return;
  askConfirm('删除这笔记录？','删除后无法恢复。','删除').then(function(ok){
    if(!ok) return;
    S.records=S.records.filter(function(r){return r.id!==E.editId;});
    save(); closeSheet(); render(); toast('已删除');
  });
};

/* 弹窗 */
var dlg=document.getElementById('dlg'), dlgResolve=null;

/* ============================================================
   安卓返回键支持
   ------------------------------------------------------------
   安卓的物理/手势返回键会直接退出整个 PWA，而 iOS 没有返回键。
   如果不处理，安卓用户打开「记一笔」时误按返回，App 直接退出、
   正在输入的内容全丢——这是安卓上最影响体验的一点。

   做法：打开面板时往历史栈压一条记录，按返回时 popstate 触发，
   我们把它拦截成「关闭面板」，只有面板都关着时才真的退出。
   ============================================================ */
var UI_HIST = '__ui_open__';
function pushUiState(){
  try{
    if(!history.state || history.state.ui !== UI_HIST){
      history.pushState({ui: UI_HIST}, '');
    }
  }catch(e){}
}
function popUiStateSilently(){
  /* 面板是被用户点「关闭」关掉的，要主动把刚才压的历史记录弹掉，
     否则用户再按一次返回会看到「没反应」 */
  try{
    if(history.state && history.state.ui === UI_HIST) history.back();
  }catch(e){}
}
window.addEventListener('popstate', function(){
  /* 用户按了返回键 → 从内到外依次关闭 */
  if(dlg && dlg.classList.contains('open')){ closeDlg(null); return; }
  if(sheet && sheet.classList.contains('open')){ closeSheet(); return; }
  /* 没有弹窗了，这一下就是真的要退出 */
});
function openDlgInternal(){
  var wasOpen = dlg.classList.contains('open');
  dlg.classList.add('open');
  if(!wasOpen) pushUiState();    /* 安卓返回键能关掉 */
}
function closeDlg(v){
  var wasOpen = dlg.classList.contains('open');
  dlg.classList.remove('open');
  if(wasOpen) popUiStateSilently();
  if(dlgResolve){ var f=dlgResolve; dlgResolve=null; f(v); }
}
function askConfirm(title,text,okLabel){
  document.getElementById('dlgTitle').textContent=title;
  var p=document.getElementById('dlgText'); p.style.display=text?'block':'none'; p.textContent=text||'';
  document.getElementById('dlgInput').style.display='none';
  document.getElementById('dlgBtns').innerHTML='<div id="dCancel">取消</div><div class="'+(okLabel==='删除'?'dgr':'pri')+'" id="dOk">'+(okLabel||'确定')+'</div>';
  openDlgInternal();
  document.getElementById('dCancel').onclick=function(){ closeDlg(false); };
  document.getElementById('dOk').onclick=function(){ closeDlg(true); };
  return new Promise(function(res){ dlgResolve=res; });
}
function askInput(title,ph,val,okLabel){
  document.getElementById('dlgTitle').textContent=title;
  document.getElementById('dlgText').style.display='none';
  var inp=document.getElementById('dlgInput');
  inp.style.display='block'; inp.type='text'; inp.placeholder=ph||''; inp.value=val||'';
  document.getElementById('dlgBtns').innerHTML='<div id="dCancel">取消</div><div class="pri" id="dOk">'+(okLabel||'确定')+'</div>';
  openDlgInternal();
  setTimeout(function(){ inp.focus(); },60);
  document.getElementById('dCancel').onclick=function(){ closeDlg(null); };
  document.getElementById('dOk').onclick=function(){ closeDlg(inp.value); };
  inp.onkeydown=function(e){ if(e.key==='Enter') closeDlg(inp.value); };
  return new Promise(function(res){ dlgResolve=res; });
}
var toastTimer=null;
function toast(msg){
  var t=document.getElementById('toast');
  t.textContent=msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){ t.classList.remove('show'); },1500);
}

/* 我的页动作 */
function editBudget(){
  askInput('设置本月预算','例如 3000',S.budget>0?(S.budget/100):'','保存').then(function(v){
    if(v===null) return;
    var n=parseFloat(v);
    if(v!=='' && (isNaN(n)||n<0)){ toast('请输入正确金额'); return; }
    S.budget = v===''?0:Math.round(n*100);
    save(); render(); toast(S.budget>0?'预算已设置':'已清除预算');
  });
}
function openAiSettings(){
  document.getElementById('dlgTitle').textContent='AI 智能分类';
  document.getElementById('dlgText').style.display='none';
  document.getElementById('dlgInput').style.display='none';
  document.getElementById('dlgBtns').innerHTML='<div id="aiClose">关闭</div>';
  openDlgInternal();
  var boxEl=dlg.querySelector('.dlg-box');
  boxEl.style.width='340px';

  var old=document.getElementById('aiWrap'); if(old) old.remove();
  var wrap=document.createElement('div'); wrap.id='aiWrap';
  wrap.innerHTML='<div style="padding:0 18px 14px;text-align:left;font-size:11.5px;line-height:1.8;color:var(--ink2)">'
    + '<div style="background:rgba(43,196,138,.07);border-radius:10px;padding:10px 12px;margin-bottom:12px">'
    + '<b style="color:var(--ink)">本地先算，没把握才问 AI</b><br>'
    + '只有「商户名+商品名」会发出去，<b>金额和时间不上传</b>。<br>'
    + '没配 Key 也能用，只是遇到陌生商户会归到「其他」。</div>'
    + '<div style="margin-bottom:10px">'
    + '<div style="font-size:10.5px;color:var(--ink3);margin-bottom:5px">服务商</div>'
    + '<select id="aiProv" style="width:100%;padding:9px 10px;border:1px solid var(--line);border-radius:9px;font-size:12.5px;font-family:inherit;background:#FBF6EA;color:var(--ink);outline:none">'
    + Object.keys(AI_PRESETS).map(function(k){
        return '<option value="'+k+'"'+(AI_CFG.provider===k?' selected':'')+'>'+AI_PRESETS[k].name+'</option>';
      }).join('')
    + '</select></div>'
    + '<div style="margin-bottom:10px">'
    + '<div style="font-size:10.5px;color:var(--ink3);margin-bottom:5px">API Key</div>'
    + '<input id="aiKey" type="password" placeholder="粘贴你的 key" value="'+esc(AI_CFG.key||'')+'"'
    + ' style="width:100%;padding:9px 10px;border:1px solid var(--line);border-radius:9px;font-size:12.5px;font-family:inherit;background:#FBF6EA;color:var(--ink);outline:none">'
    + '<div id="aiKeyLink" style="font-size:10.5px;color:var(--ink3);margin-top:5px"></div></div>'
    + '<div style="display:flex;align-items:center;justify-content:space-between;padding:9px 0">'
    + '<span style="font-size:12.5px">启用 AI 分类</span>'
    + '<div id="aiToggle" style="width:44px;height:25px;border-radius:13px;background:'+(AI_CFG.enabled?'var(--mint)':'#DCD2C2')+';position:relative;cursor:pointer;transition:.18s">'
    + '<div style="position:absolute;top:3px;left:'+(AI_CFG.enabled?'22px':'3px')+';width:19px;height:19px;border-radius:50%;background:#fff;transition:.18s;box-shadow:0 1px 3px rgba(0,0,0,.18)"></div>'
    + '</div></div>'
    + '<div id="aiMsg" style="font-size:11px;margin-top:4px;min-height:16px"></div>'
    + '<div id="aiTest" style="margin-top:8px;text-align:center;padding:9px;border-radius:9px;border:1px dashed rgba(43,196,138,.45);color:var(--mint-d);font-size:12px;cursor:pointer;background:rgba(43,196,138,.05)">测试连接</div>'
    + '</div>';
  boxEl.insertBefore(wrap, document.getElementById('dlgBtns'));

  var cfg = { provider:AI_CFG.provider, key:AI_CFG.key||'', enabled:!!AI_CFG.enabled };

  function refreshLink(){
    var p = AI_PRESETS[cfg.provider];
    var el = document.getElementById('aiKeyLink');
    if(el) el.innerHTML = '获取 Key：<a href="'+p.link+'" target="_blank" style="color:var(--mint-d);text-decoration:none">'+p.link.replace(/^https?:\/\//,'')+'</a>';
  }
  refreshLink();

  document.getElementById('aiProv').onchange=function(e){
    cfg.provider = e.target.value;
    refreshLink();
  };
  document.getElementById('aiKey').oninput=function(e){
    cfg.key = e.target.value.trim();
  };
  document.getElementById('aiToggle').onclick=function(){
    cfg.enabled = !cfg.enabled;
    this.style.background = cfg.enabled ? 'var(--mint)' : '#DCD2C2';
    this.firstChild.style.left = cfg.enabled ? '22px' : '3px';
  };
  document.getElementById('aiTest').onclick=function(){
    var msg=document.getElementById('aiMsg');
    if(!cfg.key){ msg.innerHTML='<span style="color:var(--red)">先填 API Key</span>'; return; }
    msg.innerHTML='<span style="color:var(--ink3)">测试中…</span>';
    var backup = { provider:AI_CFG.provider, key:AI_CFG.key, enabled:AI_CFG.enabled };
    AI_CFG = cfg;
    aiTestConnection().then(function(r){
      AI_CFG = backup;
      msg.innerHTML = r.ok
        ? '<span style="color:var(--mint-d)">✓ '+esc(r.msg)+'</span>'
        : '<span style="color:var(--red)">✗ '+esc(r.msg)+'</span>';
    });
  };
  document.getElementById('aiClose').onclick=function(){
    AI_CFG = cfg;
    saveAiCfg(cfg);
    wrap.remove(); boxEl.style.width=''; closeDlg(true); render();
    toast(cfg.enabled && cfg.key ? 'AI 分类已开启' : 'AI 分类已关闭');
  };
}

function openCats(){
  document.getElementById('dlgTitle').textContent='分类管理';
  document.getElementById('dlgText').style.display='none';
  document.getElementById('dlgInput').style.display='none';
  document.getElementById('dlgBtns').innerHTML='<div class="pri" id="cmClose">完成</div>';
  openDlgInternal();
  var boxEl=dlg.querySelector('.dlg-box');
  var old=document.getElementById('cmWrap'); if(old) old.remove();
  var wrap=document.createElement('div'); wrap.id='cmWrap';
  wrap.innerHTML='<div class="seg" style="margin:0 14px 10px">'
    + '<div data-cmt="expense" class="on">支出</div><div data-cmt="income">收入</div><div data-cmt="none">不计入</div></div>'
    + '<div class="cm-list" id="cmList"></div>'
    + '<div class="cm-add"><input class="e" id="cmIcon" maxlength="2" placeholder="🍜" value="🍜"><input class="n" id="cmName" maxlength="6" placeholder="分类名"><button id="cmAdd">添加</button></div>';
  boxEl.insertBefore(wrap,document.getElementById('dlgBtns'));
  boxEl.style.width='330px';
  var cmType='expense';
  function paint(){
    var arr=S.cats[cmType];
    document.getElementById('cmList').innerHTML=arr.map(function(c){
      return '<div class="cm-row"><div class="ci" style="color:'+catColor(cmType,c.id)+'">'+catIcon(c.id)+'</div><span>'+esc(c.name)+'</span><div class="x" data-del="'+c.id+'">✕</div></div>';
    }).join('') || '<div style="padding:22px;text-align:center;color:#C3B6A3;font-size:13px">还没有分类</div>';
    Array.prototype.forEach.call(document.querySelectorAll('#cmList .x'),function(el){
      el.onclick=function(){
        var id=el.getAttribute('data-del');
        if(S.cats[cmType].length<=1){ toast('至少要留一个分类'); return; }
        var others=S.cats[cmType].filter(function(c){return c.id!==id;});
        var target=others.filter(function(c){return c.name==='其他';})[0]||others[0];
        S.records.forEach(function(r){ if(r.type===cmType&&r.catId===id) r.catId=target.id; });
        S.cats[cmType]=others;
        save(); paint(); toast('已删除并合并');
      };
    });
  }
  Array.prototype.forEach.call(wrap.querySelectorAll('[data-cmt]'),function(el){
    el.onclick=function(){
      cmType=el.getAttribute('data-cmt');
      Array.prototype.forEach.call(wrap.querySelectorAll('[data-cmt]'),function(x){ x.classList.toggle('on',x===el); });
      paint();
    };
  });
  document.getElementById('cmAdd').onclick=function(){
    var icon=document.getElementById('cmIcon').value.trim()||'📌';
    var name=document.getElementById('cmName').value.trim();
    if(!name){ toast('请填写分类名称'); return; }
    if(S.cats[cmType].some(function(c){return c.name===name;})){ toast('已有同名分类'); return; }
    S.cats[cmType].push({id:'c'+Date.now(),name:name,icon:icon});
    save(); document.getElementById('cmName').value=''; paint(); toast('已添加');
  };
  document.getElementById('cmClose').onclick=function(){ wrap.remove(); boxEl.style.width=''; closeDlg(true); render(); };
  paint();
}
/* ============ 账单导入（微信 xlsx / 支付宝 csv） ============ */
/* 实测格式：前若干行是说明，表头行含「交易时间」与「收/支」
   表头：交易时间,交易类型,交易对方,商品,收/支,金额(元),支付方式,当前状态,交易单号,商户单号,备注
   金额列可能写成 ¥12.00 或 12.00，收/支可能含空格 */

function parseCsvLine(line){
  var out=[], cur='', inQ=false;
  for(var i=0;i<line.length;i++){
    var ch=line[i];
    if(inQ){
      if(ch==='"'){
        if(line[i+1]==='"'){ cur+='"'; i++; }
        else inQ=false;
      }else cur+=ch;
    }else{
      if(ch==='"') inQ=true;
      else if(ch===','){ out.push(cur); cur=''; }
      else cur+=ch;
    }
  }
  out.push(cur);
  return out;
}

/* 解析金额 → 返回「分」
   必须兼容多种格式，否则海外账单会错 100~1000 倍：
     · 13.9        微信/支付宝（纯数字）
     · 1,234.56    英美千分位（逗号分组，点小数）
     · 1.234,56    欧元区（点分组，逗号小数）
     · 1234,56     欧洲（逗号当小数点）
     · 1 234.56    空格分组
     · 1'234.56    瑞士（撇号分组）
   判断依据：找最后一个分组符/小数符，它才是小数点。 */
function parseMoney(s){
  if(s === null || s === undefined) return 0;
  var t = String(s).trim()
    .replace(/^[¥￥$€£]\s*/, '')      /* 去货币符号 */
    .replace(/\s*元$/, '')            /* 去尾部「元」 */
    .replace(/[ \u00A0]/g, '');       /* 去空格（含不换行空格） */

  if(!t) return 0;

  var negative = /^-/.test(t);
  t = t.replace(/^-/, '');

  /* 只剩数字、点、逗号、撇号才继续，否则当无效 */
  if(!/^[\d.,']+$/.test(t)) return 0;

  var lastDot = t.lastIndexOf('.');
  var lastComma = t.lastIndexOf(',');
  var lastApos = t.lastIndexOf("'");

  if(lastComma > lastDot && lastComma > lastApos){
    var afterComma = t.slice(lastComma + 1);
    var commaCount = (t.match(/,/g) || []).length;
    /* 判断逗号是小数点还是千分位：
       · 逗号后面正好 3 位，且没有点 → 更可能是千分位（1,234 = 1234）
         因为金额出现 3 位小数极罕见，而千分位分组必然 3 位
       · 逗号后面 1~2 位 → 小数点（1234,56 = 1234.56）
       · 有多个逗号且都是 3 位分组 → 千分位（1,234,567） */
    var treatAsGrouping = (afterComma.length === 3 && lastDot === -1)
                       || (commaCount > 1 && /^\d{3}(,\d{3})+$/.test(t));

    if(treatAsGrouping){
      t = t.replace(/,/g, '');
    } else {
      t = t.replace(/[.']/g, '').replace(',', '.');
    }
  } else {
    /* 点或无小数分隔符 → 逗号和撇号都是分组符 */
    t = t.replace(/[,']/g, '');
  }

  var n = parseFloat(t);
  if(isNaN(n)) return 0;
  /* 取绝对值：收支方向由「收/支」列决定，金额本身始终是正数。
     这样即使某些账单用负数表示支出，也不会把统计搞乱。 */
  return Math.round(Math.abs(n) * 100);
}

/* ============================================================
   xlsx 读取（不依赖任何外部库）
   
   .xlsx 本质是个 ZIP，里面是 XML。浏览器原生能做这两件事：
     - ZIP 解压：DecompressionStream('deflate-raw')，Safari 16.4+ / Chrome 80+
     - XML 解析：DOMParser
   
   我们只需要读「第一个工作表」的单元格，转成二维数组，
   后面复用 CSV 那套表头识别逻辑。
   
   ⚠️ 不支持 .xls（97-2003 的二进制格式），那个格式太老，
      微信也不会导出成那样。真遇到就提示用户另存为 xlsx。
   ============================================================ */

/* 读 ZIP 中央目录，返回 {文件名: {offset, compressedSize, method}} */
function zipReadEntries(buf){
  var u8 = new Uint8Array(buf);
  var dv = new DataView(buf);

  /* 找 End of Central Directory（EOCD），签名 0x06054b50，从尾部往前扫 */
  var eocd = -1;
  for(var i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--){
    if(dv.getUint32(i, true) === 0x06054b50){ eocd = i; break; }
  }
  if(eocd < 0) throw new Error('不是有效的 xlsx（找不到 ZIP 结尾）');

  var count = dv.getUint16(eocd + 10, true);
  var cdOffset = dv.getUint32(eocd + 16, true);

  var entries = {};
  var p = cdOffset;
  for(var n = 0; n < count; n++){
    if(dv.getUint32(p, true) !== 0x02014b50) break;
    var method = dv.getUint16(p + 10, true);
    var compSize = dv.getUint32(p + 20, true);
    var nameLen = dv.getUint16(p + 28, true);
    var extraLen = dv.getUint16(p + 30, true);
    var commentLen = dv.getUint16(p + 32, true);
    var localOffset = dv.getUint32(p + 42, true);
    var name = new TextDecoder('utf-8').decode(u8.subarray(p + 46, p + 46 + nameLen));
    entries[name] = { method: method, compSize: compSize, offset: localOffset };
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

/* 取某个条目的原始压缩数据（跳过 local header） */
function zipExtract(buf, entry){
  var dv = new DataView(buf);
  var p = entry.offset;
  if(dv.getUint32(p, true) !== 0x04034b50) throw new Error('ZIP 局部头损坏');
  var nameLen = dv.getUint16(p + 26, true);
  var extraLen = dv.getUint16(p + 28, true);
  var start = p + 30 + nameLen + extraLen;
  return new Uint8Array(buf, start, entry.compSize);
}

/* 解压一个 ZIP 条目成文本 */
async function zipExtractText(buf, entries, name){
  var entry = entries[name];
  if(!entry) return null;
  var raw = zipExtract(buf, entry);
  if(entry.method === 0){
    /* 未压缩，直接解码 */
    return new TextDecoder('utf-8').decode(raw);
  }
  if(entry.method !== 8) throw new Error('不支持的 ZIP 压缩方式：' + entry.method);
  if(typeof DecompressionStream === 'undefined'){
    throw new Error('这个浏览器太旧，不支持解压。请换新版 Safari 或 Chrome。');
  }
  var ds = new DecompressionStream('deflate-raw');
  var stream = new Blob([raw]).stream().pipeThrough(ds);
  var out = await new Response(stream).arrayBuffer();
  return new TextDecoder('utf-8').decode(out);
}

/* 列名 A → 0, B → 1, AA → 26 */
function colLetterToIndex(ref){
  var m = /^([A-Z]+)/.exec(ref || '');
  if(!m) return -1;
  var s = m[1], n = 0;
  for(var i = 0; i < s.length; i++){
    n = n * 26 + (s.charCodeAt(i) - 64);
  }
  return n - 1;
}

/* 把工作表 XML 转成二维数组 */
function sheetXmlToRows(xml, sharedStrings){
  var doc = new DOMParser().parseFromString(xml, 'application/xml');
  if(doc.querySelector('parsererror')) throw new Error('工作表 XML 解析失败');

  var rowNodes = doc.getElementsByTagName('row');
  var rows = [];
  var maxRow = 0;
  var cells = [];   /* [{r, c, v}] */

  for(var i = 0; i < rowNodes.length; i++){
    var rowNode = rowNodes[i];
    var rowNum = parseInt(rowNode.getAttribute('r'), 10);
    if(!rowNum){ rowNum = maxRow + 1; }
    maxRow = Math.max(maxRow, rowNum);

    var cNodes = rowNode.getElementsByTagName('c');
    for(var j = 0; j < cNodes.length; j++){
      var c = cNodes[j];
      var ref = c.getAttribute('r');
      var colIdx = ref ? colLetterToIndex(ref) : j;
      if(colIdx < 0) colIdx = j;

      var t = c.getAttribute('t');
      var text = '';

      if(t === 'inlineStr'){
        var isNode = c.getElementsByTagName('is')[0];
        if(isNode) text = isNode.textContent || '';
      } else if(t === 's'){
        /* 共享字符串：值是个索引 */
        var vNode = c.getElementsByTagName('v')[0];
        if(vNode){
          var idx = parseInt(vNode.textContent, 10);
          text = (sharedStrings && sharedStrings[idx]) || '';
        }
      } else {
        /* 数值或其他：直接取 v */
        var v2 = c.getElementsByTagName('v')[0];
        text = v2 ? (v2.textContent || '') : '';
      }
      cells.push({ r: rowNum - 1, c: colIdx, v: text });
    }
  }

  /* 铺进二维数组 */
  for(var k = 0; k < cells.length; k++){
    var cell = cells[k];
    if(!rows[cell.r]) rows[cell.r] = [];
    rows[cell.r][cell.c] = cell.v;
  }

  /* 补齐空格 → 保证每行是连续字符串数组 */
  var out = [];
  for(var ri = 0; ri < rows.length; ri++){
    if(!rows[ri]){ out.push([]); continue; }
    var line = [];
    for(var ci = 0; ci < rows[ri].length; ci++){
      line.push(rows[ri][ci] === undefined ? '' : rows[ri][ci]);
    }
    out.push(line);
  }
  return out;
}

/* 读 xlsx → 二维数组 */
async function readXlsxRows(buf){
  var entries = zipReadEntries(buf);

  /* 共享字符串表（可能不存在） */
  var sharedStrings = [];
  var ssName = 'xl/sharedStrings.xml';
  if(entries[ssName]){
    var ssXml = await zipExtractText(buf, entries, ssName);
    if(ssXml){
      var ssDoc = new DOMParser().parseFromString(ssXml, 'application/xml');
      var siNodes = ssDoc.getElementsByTagName('si');
      for(var i = 0; i < siNodes.length; i++){
        /* 一个 si 里可能有多个 t（富文本分段），拼起来 */
        var tNodes = siNodes[i].getElementsByTagName('t');
        var s = '';
        for(var j = 0; j < tNodes.length; j++) s += (tNodes[j].textContent || '');
        sharedStrings.push(s);
      }
    }
  }

  /* 找第一个工作表：优先 sheet1.xml */
  var sheetName = 'xl/worksheets/sheet1.xml';
  if(!entries[sheetName]){
    var candidates = Object.keys(entries).filter(function(n){
      return /^xl\/worksheets\/sheet\d+\.xml$/.test(n);
    }).sort();
    if(!candidates.length) throw new Error('xlsx 里找不到工作表');
    sheetName = candidates[0];
  }

  var sheetXml = await zipExtractText(buf, entries, sheetName);
  if(!sheetXml) throw new Error('工作表内容读不出来');
  return sheetXmlToRows(sheetXml, sharedStrings);
}

/* 微信交易类型 → 我们的分类
   微信账单里「交易对方」常是商户名，「商品」是具体买了什么，
   两者都要匹配，否则「楼下面馆 / 牛肉面」这种会落到「其他」*/
/* ============================================================
   智能分类
   
   思路：不打「命中第一个就返回」，那样「美团买菜」会被归成餐饮。
   改成打分制 —— 每条规则给某类加分，最后取最高分。
   
   三个信号源：
     1. 商户/商品名里的关键词（强信号，分高）
     2. 微信的交易类型（如「商户消费」「转账」，弱信号）
     3. 你手动改过的分类（学习记忆，权重最高）
   
   全部本地计算，不联网。
   ============================================================ */

/* 支付宝账单自带「交易分类」列（餐饮美食 / 交通出行 / 日用百货…），
   这是支付宝官方打的标，比我们用关键词猜准确得多，所以优先级最高。
   映射不上的再走关键词规则。 */
var ALIPAY_CAT_MAP = {
  /* 支出类 */
  '餐饮美食':   'e1',
  '交通出行':   'e2',
  '爱车养车':   'e2',
  '日用百货':   'e3',
  '服饰装扮':   'e3',
  '数码电器':   'e3',
  '美容美发':   'e3',
  '母婴亲子':   'e3',
  '宠物':       'e3',
  '商业服务':   'e3',
  '文化休闲':   'e4',
  '运动户外':   'e4',
  '酒店旅游':   'e4',
  '住房物业':   'e5',
  '生活服务':   'e5',
  '水电煤缴费': 'e5',
  '医疗健康':   'e6',
  '教育培训':   'e7',
  '图书文娱':   'e7',
  '人情往来':   'e8',
  '红包':       'e8',
  '转账红包':   'e8',   /* 真实账单里是给同学转饭钱，属人情 */
  '通讯':       'e9',
  '充值缴费':   'e9',

  /* 中性类：账户互转、信用还款、基金买卖都不算消费 */
  '转账':       'n1',
  '账户存取':   'n1',
  '信用借还':   'n2',
  '投资理财':   'n3',
  '退款':       'i5',

  /* 收入类 */
  '收入':       'i1',

  /* 兜底 */
  '其他':       'e10'
};

/* 关键词 → 类别，带权重。
   权重 3 = 几乎确定（星巴克、地铁），2 = 比较可能，1 = 弱相关 */
var CAT_RULES = {
  e1: {  /* 餐饮 —— 含真实账单里出现过的店名 */
    3: ['肯德基','麦当劳','星巴克','瑞幸','luckin','喜茶','奈雪','蜜雪冰城','海底捞','西贝','太二',
        '必胜客','汉堡王','华莱士','老乡鸡','真功夫','吉野家','赛百味','德克士','呷哺','外婆家',
        '绿茶餐厅','肯德基宅急送','美团外卖','益禾堂','茶百道','古茗','书亦烧仙草','沪上阿姨',
        '张亮麻辣烫','杨国福','缙云烧饼','沙县小吃','兰州拉面','魏家凉皮','华莱士'],
    2: ['餐饮','饭店','餐厅','外卖','食堂','快餐','小吃','面馆','拉面','米线','米粉','粉店','粥店',
        '包子铺','饺子馆','馄饨','麻辣烫','冒菜','香锅','烧烤','烤肉','火锅','串串','汉堡','披萨',
        '寿司','料理','茶餐厅','甜品','烘焙','蛋糕','面包房','奶茶','咖啡','果切','生煎','小笼包',
        '煎饼','卤味','里的面','的面','米粉店','砂锅','煲仔饭','盖浇饭','炒饭','烤鱼','小龙虾',
        '饺子','包子','饮品','豆浆','油条','早点','饭团','轻食','沙拉','粥','美团','饿了么',
        '自助餐','美食','餐饮核销','锅锅香','甜心','酒厂','饭店'],
    1: ['食品','饮料','零食','生鲜','水果','饿了么','food','cafe','coffee','tea','restaurant','bakery',
        '大学','学院','校园卡','高校']
  },
  e2: {  /* 交通 */
    3: ['滴滴出行','高德打车','T3出行','曹操出行','首汽约车','神州专车','哈啰','青桔','美团单车',
        '中国铁路','12306','东方航空','南方航空','国航','春秋航空','中国石化','中国石油','ETC',
        '美团打车'],
    2: ['地铁','公交','出租车','网约车','高铁','火车','机票','航空','加油','停车','单车','车费',
        '过路费','油费','充电桩','代驾','滴滴','打车','洗车','年检','车检','共享单车'],
    1: ['交通','出行','燃油','道路','运输','铁路','车']
  },
  e3: {  /* 购物 —— 含网购平台、校园店、自动售货 */
    3: ['京东','淘宝','天猫','拼多多','唯品会','苏宁易购','山姆','Costco','沃尔玛','家乐福','永辉',
        '盒马','大润发','华润万家','物美','名创优品','无印良品','优衣库','宜家','小米之家',
        'Apple Store','美团买菜','美团优选','多多买菜','叮咚买菜','朴朴','每日优鲜',
        '抖音电商','抖音商城','小红书','得物','网易严选','华汇壹品','深邦智能柜',
        '好想来','学友便利','便利','驿站'],
    2: ['超市','便利店','商场','购物','百货','罗森','全家','7-11','便利蜂','美宜佳','屈臣氏',
        '丝芙兰','服饰','服装','鞋','包','日用品','洗护','纸巾','洗衣液','数码','电器','家具',
        '家居','母婴','宠物','眼镜','隐形眼镜','美瞳','卫衣','外套','耳饰','饰品','先购后付',
        '自动售货','售货机'],
    1: ['淘宝','京东','商城','店铺','贸易','商贸','电子商务','买']
  },
  e4: {  /* 娱乐 */
    3: ['腾讯视频','爱奇艺','优酷','芒果TV','哔哩哔哩','B站','网易云音乐','QQ音乐','Steam','Netflix',
        '猫眼电影','淘票票','万达影城','CGV','猫眼'],
    2: ['电影','影院','游戏','视频会员','音乐','娱乐','剧本杀','密室','KTV','演出','演唱会','门票',
        '展览','话剧','livehouse','桌游','电竞','网吧','接发','美发','理发','美容','app store','icloud'],
    1: ['娱乐','文化','传媒','票务','会员']
  },
  e5: {  /* 居住 */
    3: ['链家','自如','贝壳','我爱我家','国家电网','南方电网','燃气公司','自来水'],
    2: ['房租','物业费','物业','水费','电费','燃气费','取暖费','供暖','租金','住房','宽带',
        '维修','家政','保洁','装修','租房','押金'],
    1: ['居住','房屋','中介']
  },
  e6: {  /* 医疗 */
    3: ['医院','人民医院','中心医院','协和','三甲','挂号','大药房','老百姓大药房','益丰','一心堂',
        '叮当快药','视客眼镜'],
    2: ['药','诊所','体检','医疗','口腔','牙科','眼科','门诊','疫苗','药店','医药','康复',
        '住院','化验','中医'],
    1: ['健康','医学','卫生院','保健']
  },
  e7: {  /* 学习 —— 含打印店、校园服务 */
    3: ['当当','得到','知乎盐选','扇贝','百词斩','新东方','学而思','猿辅导','窝趣','云打印'],
    2: ['书店','图书','课程','学费','教育','培训','文具','考试','网课','教材','辅导','驾校',
        '培训班','打印','复印','文印'],
    1: ['学习','图书','出版','知识','教育']
  },
  e8: {  /* 人情 */
    3: ['份子钱','随礼','红包','群收款'],
    2: ['礼金','礼物','礼品','结婚','喜宴','寿宴','满月','升学宴','花圈','奠仪','人情'],
    1: ['礼','庆','婚庆']
  },
  e9: {  /* 通讯 —— 含校园网费 */
    3: ['中国移动','中国联通','中国电信','中国广电','湖北联通'],
    2: ['话费','流量','宽带费','手机充值','运营商','充值','交费','网费'],
    1: ['通信','通讯','网络','电话']
  },
  e10: { /* 其他 —— 兜底，不给关键词 */
  }
};

/* 收入关键词 */
var INCOME_RULES = {
  i1: { 3: ['工资','薪酬','奖金'], 2: ['薪','月薪','年终奖','绩效','补贴'], 1: ['薪资','劳务报酬'] },
  i2: { 3: ['兼职','稿费'], 2: ['劳务','外快','私活','稿酬'], 1: ['收入'] },
  i3: { 3: ['零钱通收益','余额宝','基金收益'], 2: ['理财','收益','利息','分红','基金'], 1: ['投资'] },
  i4: { 3: ['红包'], 2: ['压岁钱','礼金'], 1: ['赠予'] },
  i5: { 3: ['退款','退货'], 2: ['返还','退回'], 1: ['退款单'] }
};

/* 商户名规范化：把「星巴克(国贸店)」→「星巴克」，「MENU 美团外卖」→「美团外卖」 */
function normalizeMerchant(s){
  if(!s) return '';
  var t = String(s);
  /* 去掉括号内容：全角/半角/方括号 */
  t = t.replace(/[（(【\[][^）)】\]]*[）)】\]]/g, '');
  /* 去掉常见前缀后缀噪音 */
  t = t.replace(/^(支付宝|微信支付|财付通|银联|美团|饿了么)[-—:：\s]*/i, '');
  t = t.replace(/[-—_\s]*(旗舰店|专卖店|专营店|分店|门店|店)$/g, '');
  /* 去掉编号、连续数字 */
  t = t.replace(/\d{4,}/g, '');
  /* 折叠空白 */
  t = t.replace(/\s+/g, ' ').trim();
  return t;
}

/* 给一个字符串在某类规则上打分 */
function scoreAgainst(text, ruleSet){
  var score = 0;
  var hits = [];
  [3, 2, 1].forEach(function(w){
    var list = ruleSet[w] || [];
    for(var i = 0; i < list.length; i++){
      var kw = list[i];
      if(kw && text.indexOf(kw) !== -1){
        /* 长关键词更可信：「星巴克」比「巴」这种强得多 */
        var bonus = kw.length >= 4 ? 1 : 0;
        score += w + bonus;
        hits.push(kw);
      }
    }
  });
  return { score: score, hits: hits };
}

/* 学习记忆：用户手动改过的分类，按商户名记住 */
function getLearnedMap(){
  if(!S.learned) S.learned = {};
  return S.learned;
}

function learnCategory(merchant, type, catId){
  var key = normalizeMerchant(merchant);
  if(!key || !catId || !type) return;
  if(!S.learned) S.learned = {};
  /* 用 类型+商户 作为键，避免「美团」在支出和收入里混淆 */
  S.learned[type + '::' + key] = catId;
}

function lookupLearned(merchant, type){
  var key = normalizeMerchant(merchant);
  if(!key || !S.learned) return null;
  return S.learned[type + '::' + key] || null;
}

/* 主分类函数：返回 {catId, score, reason} */
function classifyExpense(tradeType, counterparty, product){
  var mName = normalizeMerchant(counterparty);
  var pName = normalizeMerchant(product);
  var raw = (tradeType || '') + ' ' + (counterparty || '') + ' ' + (product || '');

  /* 先查学习记忆 —— 商户名精确匹配优先 */
  var learned = lookupLearned(counterparty, 'expense') || lookupLearned(product, 'expense');
  if(learned) return { catId: learned, score: 99, reason: '你之前把它归到这类' };

  var best = null;
  Object.keys(CAT_RULES).forEach(function(catId){
    if(catId === 'e10') return;
    /* 商户名权重更高：商户名命中算 1.5 倍 */
    var sBody = scoreAgainst(raw, CAT_RULES[catId]);
    var sMerchant = scoreAgainst(mName, CAT_RULES[catId]);
    var total = sBody.score + Math.round(sMerchant.score * 0.5);

    /* 商品名也看一眼 */
    var sProduct = scoreAgainst(pName, CAT_RULES[catId]);
    total += Math.round(sProduct.score * 0.5);

    if(total > 0 && (!best || total > best.score)){
      best = { catId: catId, score: total, reason: sBody.hits.slice(0, 2).join('/') || sMerchant.hits.slice(0,2).join('/') };
    }
  });

  /* 分数太低就当其他，避免瞎猜 */
  if(!best || best.score < 3) return { catId: 'e10', score: best ? best.score : 0, reason: '' };
  return best;
}

function classifyIncome(tradeType, counterparty, product){
  var mName = normalizeMerchant(counterparty);
  var pName = normalizeMerchant(product);
  var raw = (tradeType || '') + ' ' + (counterparty || '') + ' ' + (product || '');

  var learned = lookupLearned(counterparty, 'income') || lookupLearned(product, 'income');
  if(learned) return { catId: learned, score: 99, reason: '你之前把它归到这类' };

  var best = null;
  Object.keys(INCOME_RULES).forEach(function(catId){
    var s = scoreAgainst(raw, INCOME_RULES[catId]).score
          + Math.round(scoreAgainst(mName, INCOME_RULES[catId]).score * 0.5);
    if(s > 0 && (!best || s > best.score)) best = { catId: catId, score: s };
  });
  if(!best || best.score < 2) return { catId: 'i6', score: best ? best.score : 0 };
  return best;
}

/* 兼容旧调用：只要类别 id 的场景 */
function mapWxCategory(tradeType, counterparty, product){
  return classifyExpense(tradeType, counterparty, product).catId;
}

/* ============================================================
   AI 分类（可选，需自备 API Key）
   
   设计原则：
     1. 本地先算。本地有把握（分数 >= 3）就直接用，不浪费请求。
     2. 只把「商户名 + 商品名」发出去，不发金额、不发时间、不发账号。
     3. 批量问：一次问 20 条，减少请求数。
     4. 失败不影响主流程，退回本地结果。
   
   支持的免费服务（都通过 CORS 验证）：
     · 智谱 GLM-4-Flash     免费，注册送额度
     · 硅基流动 SiliconFlow  有免费模型
     · DeepSeek            便宜，需充值
     · 月之暗面 Kimi        有免费额度
   ============================================================ */

var AI_PRESETS = {
  zhipu: {
    name: '智谱 GLM-4-Flash（免费）',
    url: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    model: 'glm-4-flash',
    link: 'https://open.bigmodel.cn/usercenter/apikeys'
  },
  siliconflow: {
    name: '硅基流动（有免费模型）',
    url: 'https://api.siliconflow.cn/v1/chat/completions',
    model: 'Qwen/Qwen2.5-7B-Instruct',
    link: 'https://cloud.siliconflow.cn/account/ak'
  },
  deepseek: {
    name: 'DeepSeek（需充值，很便宜）',
    url: 'https://api.deepseek.com/v1/chat/completions',
    model: 'deepseek-chat',
    link: 'https://platform.deepseek.com/api_keys'
  },
  moonshot: {
    name: '月之暗面 Kimi（有免费额度）',
    url: 'https://api.moonshot.cn/v1/chat/completions',
    model: 'moonshot-v1-8k',
    link: 'https://platform.moonshot.cn/console/api-keys'
  }
};

var AI_CFG_KEY = 'xiaozhangben.ai.v1';

function loadAiCfg(){
  try{
    var raw = localStorage.getItem(AI_CFG_KEY);
    if(raw) return JSON.parse(raw);
  }catch(e){}
  return { provider:'zhipu', key:'', enabled:false };
}
function saveAiCfg(cfg){
  try{ localStorage.setItem(AI_CFG_KEY, JSON.stringify(cfg)); }catch(e){}
}
var AI_CFG = loadAiCfg();

/* 类目清单，给 AI 看的说明 */
var CAT_DESC = {
  e1:'餐饮（吃饭、外卖、饮料、咖啡、奶茶）',
  e2:'交通（打车、公交地铁、加油、停车、机票火车）',
  e3:'购物（超市、网购、日用品、服饰、数码）',
  e4:'娱乐（电影、游戏、会员、演出、KTV）',
  e5:'居住（房租、物业、水电燃气、宽带）',
  e6:'医疗（看病、买药、体检）',
  e7:'学习（书、课程、培训、文具）',
  e8:'人情（红包、礼金、随礼）',
  e9:'通讯（话费、流量、网费）',
  e10:'其他（上面都不属于）'
};

/* 调 AI 批量分类。items: [{who, prod}], 返回 Promise<[catId|null]> */
async function aiClassifyBatch(items, onProgress){
  if(!AI_CFG.enabled || !AI_CFG.key) return null;
  var preset = AI_PRESETS[AI_CFG.provider] || AI_PRESETS.zhipu;

  var results = new Array(items.length).fill(null);
  var BATCH = 20;

  for(var start = 0; start < items.length; start += BATCH){
    var chunk = items.slice(start, start + BATCH);
    var lines = chunk.map(function(it, i){
      return (i + 1) + '. 商户：' + (it.who || '未知') + '；商品：' + (it.prod || '未知');
    }).join('\n');

    var catList = Object.keys(CAT_DESC).map(function(k){
      return k + '=' + CAT_DESC[k];
    }).join('\n');

    var prompt = '你是记账分类器。请给下面每笔消费选一个最合适的类别。\n\n'
      + '可选类别：\n' + catList + '\n\n'
      + '待分类：\n' + lines + '\n\n'
      + '只输出 JSON 数组，每个元素是类别 id，顺序与输入一致。'
      + '例如：["e1","e3","e10"]。不要任何解释、不要代码块标记。';

    try{
      var resp = await fetch(preset.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + AI_CFG.key
        },
        body: JSON.stringify({
          model: preset.model,
          messages: [
            { role: 'system', content: '你是精确的记账分类器，只输出 JSON 数组。' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.1,
          max_tokens: 500
        })
      });

      if(!resp.ok){
        var errText = await resp.text();
        throw new Error('HTTP ' + resp.status + ' ' + errText.slice(0, 100));
      }

      var data = await resp.json();
      var content = data.choices && data.choices[0] && data.choices[0].message
                    ? data.choices[0].message.content : '';

      /* 从返回里抠出 JSON 数组 */
      var arrMatch = content.match(/\[[\s\S]*?\]/);
      if(!arrMatch) throw new Error('AI 返回格式不对');
      var ids = JSON.parse(arrMatch[0]);

      for(var j = 0; j < chunk.length && j < ids.length; j++){
        var id = String(ids[j] || '').trim();
        if(CAT_DESC[id] || id === 'e10'){
          results[start + j] = id;
        }
      }
      if(onProgress) onProgress(Math.min(start + BATCH, items.length), items.length);
    }catch(err){
      /* 单批失败不影响其他批，记录错误后继续 */
      console.warn('AI 分类失败：', err.message);
      if(onProgress) onProgress(start, items.length, err.message);
      break;
    }
  }
  return results;
}

/* 测试连接：发一条最小请求 */
async function aiTestConnection(){
  var preset = AI_PRESETS[AI_CFG.provider] || AI_PRESETS.zhipu;
  try{
    var resp = await fetch(preset.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + AI_CFG.key
      },
      body: JSON.stringify({
        model: preset.model,
        messages: [{ role: 'user', content: '回复"OK"两个字' }],
        max_tokens: 10
      })
    });
    if(!resp.ok){
      var t = await resp.text();
      return { ok:false, msg: 'HTTP ' + resp.status + '：' + t.slice(0, 120) };
    }
    var d = await resp.json();
    var c = d.choices && d.choices[0] ? d.choices[0].message.content : '';
    return { ok:true, msg: '连接正常（返回：' + String(c).slice(0, 20) + '）' };
  }catch(e){
    return { ok:false, msg: '网络错误：' + e.message };
  }
}

/* 把 CSV 文本切成「行数组」，与 xlsx 的输出格式统一 */
function csvTextToRows(text){
  text = text.replace(/^\uFEFF/, '');
  var lines = text.split(/\r\n|\n|\r/);
  var rows = [];
  for(var i = 0; i < lines.length; i++){
    rows.push(parseCsvLine(lines[i]));
  }
  return rows;
}

/* 核心：从「行数组」里抽出微信账单记录
   入参 rows 是二维数组（CSV 和 xlsx 都转成这个） */
function parseWxBillRows(rows){
  /* 找表头行。
     微信表头含「交易时间」「收/支」；支付宝 CSV 表头在第 24 行左右，
     列名是「交易时间 … 收/支 …」，同样能命中。
     所以扫描范围要放到 40 行（支付宝前面说明文字更多）。 */
  var headerIdx = -1;
  for(var i = 0; i < Math.min(rows.length, 40); i++){
    var joined = (rows[i] || []).join('|');
    if(joined.indexOf('交易时间') !== -1 && joined.indexOf('收/支') !== -1){
      headerIdx = i; break;
    }
  }
  if(headerIdx === -1){
    return {ok:false, err:'没找到表头（需要含「交易时间」和「收/支」的行）。确认是微信支付或支付宝账单。'};
  }

  /* 读微信自己写在表头前的汇总行，用来对账：
     「共452笔记录」「收入：66笔 10717.82元」「支出：355笔 7941.81元」「中性交易：31笔 8797.70元」
     有了它就能告诉用户「我们的数字和微信差在哪」。 */
  var official = { total:null, income:null, expense:null, neutral:null };
  for(var q = 0; q < headerIdx; q++){
    var line = (rows[q] || []).join(' ');
    var mCount = line.match(/共\s*(\d+)\s*笔/);
    if(mCount) official.total = parseInt(mCount[1], 10);
    var mInc = line.match(/收入[:：]\s*(\d+)\s*笔\s*([\d.]+)\s*元/);
    if(mInc) official.income = { count:parseInt(mInc[1],10), amount:Math.round(parseFloat(mInc[2])*100) };
    var mExp = line.match(/支出[:：]\s*(\d+)\s*笔\s*([\d.]+)\s*元/);
    if(mExp) official.expense = { count:parseInt(mExp[1],10), amount:Math.round(parseFloat(mExp[2])*100) };
    /* 中性交易：微信写「中性交易」，支付宝写「不计收支」 */
    var mNeu = line.match(/(?:中性交易|不计收支|不计入)[:：]\s*(\d+)\s*笔\s*([\d.]+)\s*元/);
    if(mNeu) official.neutral = { count:parseInt(mNeu[1],10), amount:Math.round(parseFloat(mNeu[2])*100) };
  }

  var header = (rows[headerIdx] || []).map(function(h){
    return String(h || '').replace(/^\uFEFF/, '').replace(/\s/g, '');
  });
  function col(names){
    for(var n = 0; n < names.length; n++){
      var idx = header.indexOf(names[n]);
      if(idx !== -1) return idx;
    }
    for(var k = 0; k < header.length; k++){
      for(var n2 = 0; n2 < names.length; n2++){
        if(header[k].indexOf(names[n2]) !== -1) return k;
      }
    }
    return -1;
  }
  /* 列名要同时兼容微信(xlsx)和支付宝(csv)。
   两边差异：
     · 支付宝叫「交易分类」，微信没有这列（微信靠「交易类型」）
     · 支付宝状态列叫「交易状态」，微信叫「当前状态」
     · 支付宝单号叫「交易订单号」，微信叫「交易单号」
     · 支付宝付款方式叫「收/付款方式」，微信叫「支付方式」 */
  var C = {
    time:     col(['交易时间','时间']),
    type:     col(['交易类型']),
    alipayCat:col(['交易分类']),         /* 支付宝独有：餐饮美食 / 交通出行… */
    who:      col(['交易对方','对方']),
    prod:     col(['商品','商品说明']),
    io:       col(['收/支','收支']),
    amount:   col(['金额(元)','金额']),
    pay:      col(['收/付款方式','支付方式']),
    status:   col(['交易状态','当前状态','状态']),
    orderNo:  col(['交易订单号','交易单号']),
    note:     col(['备注'])
  };
  if(C.time === -1 || C.amount === -1 || C.io === -1){
    return {ok:false, err:'缺少必要列（交易时间 / 收/支 / 金额）。当前表头：' + header.slice(0,8).join('、')};
  }

  var parsed = [];
  for(var r = headerIdx + 1; r < rows.length; r++){
    var f = rows[r] || [];
    if(!f.length) continue;
    var ioTxt = String(f[C.io] || '').replace(/\s/g, '');
    /* 收支列有三种值：
       微信：收入 / 支出 / /（中性）
       支付宝：收入 / 支出 / 不计收支
       只认「收入/支出」会把支付宝的中性交易整行跳过，所以要把「不计收支」也算进来。 */
    var isNeutralIo = /不计收支|不计入|中性/.test(ioTxt);
    if(ioTxt.indexOf('收入') === -1 && ioTxt.indexOf('支出') === -1 && !isNeutralIo) continue;

    /* 时间有两种可能：
       1) 文本 "2026-12-04 13:33:43"（CSV，或 xlsx 里存成字符串）
       2) Excel 序列号 46360.56508101852（xlsx 里存成数值，最常见）
       ⚠️ 第二种不处理会导致整份账单 0 条，是「导入没反应」的根本原因。 */
    var timeRaw = String(f[C.time] || '').trim();
    var ymd, hm;

    var m = timeRaw.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if(m){
      ymd = [+m[1], +m[2], +m[3]];
      hm = timeRaw.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    } else if(/^\d{5}(\.\d+)?$/.test(timeRaw)){
      /* Excel 序列号：以 1899-12-30 为第 0 天
         （Excel 历史上把 1900 当闰年，所以基准日往前挪一天） */
      var serial = parseFloat(timeRaw);
      var ms = Math.round((serial - 25569) * 86400 * 1000);
      var dObj = new Date(ms);
      if(isNaN(dObj.getTime())) continue;
      /* 注意要用 UTC 取值，否则时区会把日期推错一天 */
      ymd = [dObj.getUTCFullYear(), dObj.getUTCMonth() + 1, dObj.getUTCDate()];
      hm = [dObj.getUTCHours(), dObj.getUTCMinutes(), dObj.getUTCSeconds()];
    } else {
      continue;
    }
    if(!ymd || !ymd[0]) continue;

    var date = ymd[0]+'-'+pad(ymd[1])+'-'+pad(ymd[2]);
    var ts = new Date(ymd[0], ymd[1]-1, ymd[2],
                      hm ? +hm[1] : 12, hm ? +hm[2] : 0, hm && hm[3] ? +hm[3] : 0).getTime();

    var status = String(f[C.status] || '').trim();

    /* 真实支付宝账单实测（2026-09~12，260 笔）：
         · 「交易关闭」9 笔 —— 未付款的订单，绝不能算支出（含 13.70/27.82/400.18 等）
         · 「还款失败」1 笔 —— 同样没成功
         · 137 笔金额 0.00 —— 热水表/饮水机的「无实际扣款」记账，是虚拟流水
       这些如果进了账本，用户的支出会虚高、笔数会翻倍。 */
    var STATUS_SKIP = /交易关闭|还款失败|已关闭|支付失败|交易失败/;
    if(STATUS_SKIP.test(status)) continue;

    var amtRaw = parseMoney(f[C.amount]);
    if(amtRaw === 0) continue;   /* 0 元记账流水直接跳过 */

    var isRefund = /已全额退款|已退款|退款成功/.test(status);
    var type = isNeutralIo ? 'none'
             : (ioTxt.indexOf('收入') !== -1 ? 'income' : 'expense');
    var tradeType = String(f[C.type] || '').trim();
    var who = String(f[C.who] || '').trim();
    var prod = String(f[C.prod] || '').trim();
    var note = String(f[C.note] || '').trim();

    /* 支付宝账单自带官方分类（餐饮美食 / 账户存取 / 信用借还…），
       这是它的权威标记，先取出来后面多处要用。
       ⚠️ 必须在判断中性之前定义，否则会拿到 undefined */
    var aliCat = C.alipayCat !== -1 ? String(f[C.alipayCat] || '').trim() : '';
    var aliMapped = aliCat ? ALIPAY_CAT_MAP[aliCat] : null;

    /* 判断是否「不计入收支」。
       ⚠️ 以账单的「收/支」列为准 —— 这是平台自己算过的权威结果。
          真实账单实测（支付宝 260 笔）：224 笔「支出」里包含 3 笔
          「转账红包」（给同学转饭钱 499.50），支付宝明确标成支出。
          如果我们按分类再自行判成中性，支出会少算 499.50。

       所以这里只做一件事：识别平台漏标/含义模糊的情况。
       微信的做法是把「转账」一律标成中性，那我们就跟随微信的中性标注。
       （微信的收支列对转账写的是「/」，已经在上面被 isNeutralIo 挡住了） */
    var isSelfTransfer = /信用卡还款|亲情卡|零钱提现|零钱充值|理财通|转入零钱通|零钱通转出/.test(tradeType)
                      || /信用卡还款/.test(who);
    /* 微信的「转账」：收支列常写「/」，若无明确收支则按中性处理 */
    var isPlainTransfer = /^转账$/.test(tradeType)
                      && !/工资|薪|奖金|劳务|报销|稿费/.test(prod + note + who);

    /* 支付宝已明确标「不计收支」，直接采纳
       另外支付宝把「账户存取/信用借还/投资理财」也标成了不计收支，不用我们再判 */
    var isNeutral = isNeutralIo || isSelfTransfer || isPlainTransfer;

    /* 支付宝有个坑：「账户存取」类的「小荷包转出到余额」收支列写的是「收入」，
       但那是自己两个钱包之间挪钱，不是真收入（真实账单里这笔 ¥80 会把月收入虚高）。
       ⚠️ 只处理「收入」方向；「小荷包-转入」标的是「支出」，那是钱离开余额，
          性质上仍属账户互转，但支付宝把它算进了支出统计，我们跟随支付宝，
          否则总支出会和官方数字对不上。 */
    if(!isNeutral && aliCat === '账户存取' && type === 'income' && /转出|提现/.test(prod + note)){
      isNeutral = true;
    }

    var recType = isNeutral ? 'none' : type;

    var catId, catScore = 99, catReason = '';

    if(recType === 'expense'){
      if(aliMapped && aliMapped.charAt(0) === 'e'){
        catId = aliMapped; catScore = 99; catReason = '支付宝分类「'+aliCat+'」';
      } else {
        var cr = classifyExpense(tradeType, who, prod);
        catId = cr.catId; catScore = cr.score; catReason = cr.reason || '';
      }
    } else if(recType === 'income'){
      if(aliMapped && (aliMapped.charAt(0) === 'i')){
        catId = aliMapped; catScore = 99; catReason = '支付宝分类「'+aliCat+'」';
      } else {
        var ir = classifyIncome(tradeType, who, prod);
        catId = ir.catId; catScore = ir.score;
      }
    } else {
      /* 中性记录：优先用支付宝分类对应的中性类别（转账/信用还款/理财） */
      catId = (aliMapped && aliMapped.charAt(0) === 'n') ? aliMapped : 'n1';
    }

    /* 备注优先用商品名，其次对方 */
    /* 备注：
       微信给转账写的商品名是「转账备注:微信转账」这种，去掉前缀后只剩「微信转账」，
       放在账本里是噪音。有真实备注（如「生日快乐」）才保留。
       支付宝同理，商品说明是「转账」时没有信息量。 */
    var finalNote = (prod || who || note).replace(/\s+/g,' ').trim();
    finalNote = finalNote.replace(/^转账备注[:：]\s*/, '');          /* 去前缀 */
    finalNote = finalNote.replace(/^(微信转账|转账|收款|付款)$/, ''); /* 去无信息量的词 */
    if(!finalNote) finalNote = who || prod || '';
    if(finalNote === '微信转账' || finalNote === '转账') finalNote = '';
    if(finalNote.length > 20) finalNote = finalNote.slice(0,20);

    var orderNo = String(f[C.orderNo] || '').trim().replace(/^["']|["']$/g,'').replace(/\s/g,'');
    parsed.push({
      wxKey: orderNo || ('wx'+ts+f[C.amount]),
      date: date, ts: ts, type: recType,
      catId: catId, amount: parseMoney(f[C.amount]),
      note: finalNote, refunded: isRefund,
      /* catScore: 分类置信度。低分(<3)说明是兜底猜的，界面会提示 */
      catScore: catScore, catReason: catReason,
      raw: {tradeType:tradeType, who:who, status:status, pay:String(f[C.pay]||'').trim()}
    });
  }
  return {ok:true, rows:parsed, headerIdx:headerIdx, official:official};
}

/* 统一入口：CSV 文本 或 xlsx 二进制，都能进来 */
async function parseAnyBillFile(file){
  var name = (file.name || '').toLowerCase();

  if(/\.(xlsx|xlsm)$/.test(name)){
    var buf = await file.arrayBuffer();
    var rows = await readXlsxRows(buf);
    return parseWxBillRows(rows);
  }

  if(/\.xls$/.test(name)){
    return {ok:false, err:'这是旧版 .xls 格式，浏览器解不了。用 Excel 打开后「另存为」.xlsx，或者直接另存为 .csv 再导入。'};
  }

  /* CSV / TXT */
  var text = await readFileAsText(file);
  return parseWxBillRows(csvTextToRows(text));
}

/* 读文本文件，自动处理编码（微信的 CSV 有时是 GBK） */
function readFileAsText(file){
  return new Promise(function(resolve, reject){
    var rd = new FileReader();
    rd.onload = function(){
      var text = String(rd.result);

      /* 如果 UTF-8 读出来有大量替换字符，说明是 GBK，重读一次 */
      var badCount = (text.match(/\uFFFD/g) || []).length;
      if(badCount > 3){
        var rd2 = new FileReader();
        rd2.onload = function(){
          resolve(String(rd2.result));
        };
        rd2.onerror = function(){ resolve(text); };
        rd2.readAsText(file, 'GBK');
        return;
      }
      resolve(text);
    };
    rd.onerror = function(){ reject(new Error('文件读取失败')); };
    rd.readAsText(file, 'UTF-8');
  });
}

function openImport(){
  document.getElementById('dlgTitle').textContent='从账单同步';
  document.getElementById('dlgText').style.display='none';
  document.getElementById('dlgInput').style.display='none';
  document.getElementById('dlgBtns').innerHTML='<div id="imCancel">取消</div><div class="pri" id="imPick">选择文件</div>';
  openDlgInternal();
  var boxEl=dlg.querySelector('.dlg-box');
  boxEl.style.width='330px';

  var old=document.getElementById('imWrap'); if(old) old.remove();
  var wrap=document.createElement('div'); wrap.id='imWrap';
  wrap.innerHTML='<div style="padding:0 18px 16px;text-align:left;font-size:11.5px;line-height:1.8;color:var(--ink2)">'

    + '<div style="background:#FDEDDF;border-radius:12px;padding:11px 12px;margin-bottom:9px">'
    + '<b style="color:var(--ink)">微信</b><br>'
    + '我 → 服务 → 钱包 → 账单 → 右上角「···」<br>'
    + '→ 账单下载 → 用于个人对账 → 填邮箱<br>'
    + '<span style="color:var(--ink3)">收到压缩包，解压出的 .xlsx 直接导入</span></div>'

    + '<div style="background:#E4EFF5;border-radius:12px;padding:11px 12px;margin-bottom:12px">'
    + '<b style="color:var(--ink)">支付宝</b><br>'
    + '我的 → 账单 → 右上角「···」<br>'
    + '→ 开具交易流水证明 → 用于个人对账<br>'
    + '<span style="color:var(--ink3)">解压出的 .csv 直接导入（不用转编码）</span></div>'

    + '<div id="imStatus" style="color:var(--ink3)">'
    + '<b style="color:var(--ink)">两个平台都能导</b>，按交易单号自动去重。<br>'
    + '<span style="color:var(--ink3)">.xlsx / .xlsm / .csv / .txt 都可以</span></div>'
    + '</div>'
    + '<input type="file" id="imFile" accept=".xlsx,.xlsm,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" style="display:none">';
  boxEl.insertBefore(wrap, document.getElementById('dlgBtns'));

  document.getElementById('imFile').onchange=function(e){
    var f=e.target.files[0]; if(!f) return;
    var st=document.getElementById('imStatus');
    st.innerHTML='<span style="color:var(--ink3)">正在读取 '+f.name+'…</span>';

    parseAnyBillFile(f).then(function(res){
      if(!res.ok){
        st.innerHTML='<span style="color:var(--red)">'+res.err+'</span>';
        return;
      }
      st.innerHTML='<span style="color:var(--mint-d)">读到 '+res.rows.length+' 条流水</span>';
      confirmImport(res.rows, f.name, res.official);
    }).catch(function(err){
      st.innerHTML='<span style="color:var(--red)">读取失败：'+(err && err.message ? err.message : err)+'</span>';
    });
  };
  document.getElementById('imPick').onclick=function(){ document.getElementById('imFile').click(); };
  document.getElementById('imCancel').onclick=function(){ wrap.remove(); boxEl.style.width=''; closeDlg(null); };
}

function confirmImport(rows, fileName, official){
  var st=document.getElementById('imStatus');
  if(!rows.length){ st.innerHTML='<span style="color:var(--red)">文件里没有可识别的流水。</span>'; return; }

  /* 已全额退款的支出不该计入消费，单独剔除 */
  var refunded = rows.filter(function(r){ return r.refunded && r.type==='expense'; });
  var usable = rows.filter(function(r){ return !(r.refunded && r.type==='expense'); });

  /* 去重：已有 wxKey */
  var existing = {};
  S.records.forEach(function(r){ if(r.wxKey) existing[r.wxKey] = 1; });
  var fresh = usable.filter(function(r){ return !existing[r.wxKey]; });
  var dup = usable.length - fresh.length;

  var exp = 0, inc = 0;
  fresh.forEach(function(r){ if(r.type==='expense') exp+=r.amount; else if(r.type==='income') inc+=r.amount; });
  var dates = fresh.map(function(r){ return r.date; }).sort();
  var range = dates.length ? (dates[0]+' ~ '+dates[dates.length-1]) : '—';

  /* 本地没把握的（分数 < 3），交给 AI 补 */
  var unsure = fresh.filter(function(r){
    return r.type==='expense' && (!r.catScore || r.catScore < 3);
  });

  function showSummary(aiNote){
    /* 对账：拿账单自带的汇总数字和我们算的比，差在哪要说清楚。
       微信和支付宝的表头汇总格式不同，标题也要跟着换，别写成「和微信的对账」。 */
    var recon = '';
    if(official && (official.expense || official.income)){
      /* 靠文件名判断账单来源：支付宝导出文件名是「支付宝交易明细(...)」，微信是「微信支付账单流水文件」 */
      var isAlipay = /支付宝/.test(fileName || '');
      var plat = isAlipay ? '支付宝' : '微信';
      var myExp = exp, myInc = inc, myNon = 0;
      fresh.forEach(function(r){ if(r.type === 'none') myNon += r.amount; });

      var lines2 = [];
      var reasons = [];

      if(official.expense){
        var dExp = official.expense.amount - myExp;
        lines2.push(plat+'支出 ¥'+fmt(official.expense.amount)+'　本机 ¥'+fmt(myExp)
          + (Math.abs(dExp) < 100 ? '　✓ 一致' : '　少 ¥'+fmt(dExp)));
        if(Math.abs(dExp) >= 100){
          var refAmt = 0;
          refunded.forEach(function(r){ refAmt += r.amount; });
          if(refunded.length) reasons.push('已退款 '+refunded.length+' 笔 ¥'+fmt(refAmt)+' 不计数');
          if(isAlipay) reasons.push('交易关闭/还款失败的记录不算支出');
          else reasons.push('转账不计入（转出/收入均同）');
        }
      }

      if(official.income){
        var dInc = official.income.amount - myInc;
        lines2.push(plat+'收入 ¥'+fmt(official.income.amount)+'　本机 ¥'+fmt(myInc)
          + (Math.abs(dInc) < 100 ? '　✓ 一致' : '　少 ¥'+fmt(dInc)));
        if(Math.abs(dInc) >= 100){
          reasons.push(isAlipay
            ? '账户存取（小荷包等自己名下互转）不算收入'
            : '转账收到的钱归「不计入」');
        }
      }

      if(official.neutral){
        var dNeu = official.neutral.amount - myNon;
        if(Math.abs(dNeu) >= 100){
          reasons.push('不计收支里的「交易关闭/还款失败」被排除了');
        }
      }

      recon = '<div style="margin-top:8px;padding:9px 10px;background:#F5E8DC;border-radius:10px;font-size:10px;line-height:1.7;color:var(--ink2)">'
        + '<b style="color:var(--ink)">和'+plat+'的对账</b><br>'
        + lines2.join('<br>')
        + (reasons.length
            ? '<br><span style="color:var(--ink3)">差额原因：<br>· ' + Array.from(new Set(reasons)).join('<br>· ') + '</span>'
            : '')
        + '</div>';
    }

    st.innerHTML = '解析到 <b style="color:var(--ink)">'+rows.length+'</b> 笔流水<br>'
      + '新增 <b style="color:var(--mint-d)">'+fresh.length+'</b> 笔'
      + (dup?'　跳过重复 '+dup+' 笔':'')
      + (refunded.length?'　已退款 '+refunded.length+' 笔':'')+'<br>'
      + '日期范围 '+range+'<br>'
      + '支出 ¥'+fmt(exp)+'　收入 ¥'+fmt(inc)
      + recon
      + (aiNote ? '<br><span style="color:var(--ink3);font-size:11px">'+aiNote+'</span>' : '');

    var btns=document.getElementById('dlgBtns');
    btns.innerHTML='<div id="imCancel">取消</div><div class="pri" id="imDo">导入 '+fresh.length+' 笔</div>';
    document.getElementById('imCancel').onclick=function(){
      var w=document.getElementById('imWrap'); if(w) w.remove();
      dlg.querySelector('.dlg-box').style.width=''; closeDlg(null);
    };
    document.getElementById('imDo').onclick=function(){
      fresh.forEach(function(r){
        S.records.push({
          id:'w'+r.ts+Math.floor(Math.random()*9999),
          type:r.type, catId:r.catId, amount:r.amount,
          note:r.note, date:r.date, ts:r.ts, wxKey:r.wxKey,
          raw: r.raw
        });
      });
      save();
      var w=document.getElementById('imWrap'); if(w) w.remove();
      dlg.querySelector('.dlg-box').style.width=''; closeDlg(true);
      UI.cursorMonth = fresh.length ? monthOf(fresh[fresh.length-1].date) : curMonth();
      UI.tab='detail'; render();
      toast('已同步 '+fresh.length+' 笔');
    };
  }

  /* 没有待补的，或没配 AI → 直接汇总 */
  if(!unsure.length || !AI_CFG.enabled || !AI_CFG.key){
    var note = '';
    if(unsure.length && AI_CFG.enabled === false){
      note = unsure.length + ' 笔本地没把握，可在「我的 → AI 智能分类」开启后更准';
    }
    showSummary(note);
    return;
  }

  /* 调 AI 补分类 */
  st.innerHTML = '<span style="color:var(--ink3)">本地已分 '+(fresh.length-unsure.length)
    + ' 笔，正在用 AI 识别剩下 '+unsure.length+' 笔…</span>';

  aiClassifyBatch(
    unsure.map(function(r){ return { who: (r.raw && r.raw.who) || r.note, prod: r.note }; }),
    function(done, total, err){
      st.innerHTML = '<span style="color:var(--ink3)">AI 识别中 '+done+'/'+total
        + (err ? '（'+String(err).slice(0,40)+'）' : '')+'</span>';
    }
  ).then(function(ids){
    var fixed = 0;
    if(ids){
      unsure.forEach(function(r, i){
        var id = ids[i];
        if(id && id !== 'e10'){
          r.catId = id;
          r.catScore = 50;      /* 标记成「AI 判定」，比本地高、比学习低 */
          fixed++;
        }
      });
    }
    var note = fixed
      ? 'AI 补全了 ' + fixed + ' 笔分类'
      : (unsure.length ? 'AI 未补全（' + unsure.length + ' 笔仍归其他）' : '');
    showSummary(note);
  }).catch(function(err){
    showSummary('AI 出错，已退回本地结果：' + err.message);
  });
}

function exportCsv(){
  if(!S.records.length){ toast('还没有记录可导出'); return; }
  var rows=[['日期','类型','分类','金额','备注']];
  S.records.slice().sort(function(a,b){ if(a.date===b.date) return b.ts-a.ts; return a.date<b.date?1:-1; }).forEach(function(r){
    rows.push([r.date,TYPE_LABEL[r.type],catById(r.type,r.catId).name,(r.amount/100).toFixed(2),(r.note||'').replace(/"/g,'""')]);
  });
  var csv=rows.map(function(row){
    return row.map(function(c){ c=String(c); return /[",\n]/.test(c)?'"'+c+'"':c; }).join(',');
  }).join('\r\n');
  var blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});
  var url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url; a.download='小账本_'+todayStr()+'.csv';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(function(){ URL.revokeObjectURL(url); },1000);
  toast('已导出 '+S.records.length+' 笔');
}
function clearAll(){
  askConfirm('清空所有数据？','全部账目和自定义分类都会被删除，且无法恢复。建议先导出 CSV 备份。','清空').then(function(ok){
    if(!ok) return;
    S.records=[]; S.budget=0; S.cats=JSON.parse(JSON.stringify(DEFAULT_CATS));
    save(); UI.tab='detail'; render(); toast('已清空');
  });
}

/* 示例数据 */
function loadDemo(){
  var now=new Date();
  var maxDay=now.getDate();
  /* 按「本月几号」生成，第 0 号自动落到上月最后一天，天然不越界 */
  function dt(day,h,m){
    if(day < 1) day = 1;
    return new Date(now.getFullYear(),now.getMonth(),day,h,m,0,0);
  }
  /* 以「今天」为基准往前推 n 天，保证任何日期导入都有今天的记录 */
  function daysAgo(n,h,m){
    var d = new Date(now.getFullYear(),now.getMonth(),now.getDate()-n,h,m,0,0);
    return d;
  }
  function push(d,type,cat,amt,note){
    /* 不去按月份过滤：往前推的日期可能落到上月，
       保留下来，用户切到上月也能看到，数据更完整 */
    S.records.push({
      id:'d'+d.getTime()+Math.floor(Math.random()*999),
      date:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),
      type:type,catId:cat,amount:amt,note:note,ts:d.getTime()
    });
  }
  /* 今天 3 笔 */
  push(daysAgo(0, 8,12),  'expense','e1', 1250, '豆浆油条');
  push(daysAgo(0, 12,30), 'expense','e1', 3200, '楼下快餐');
  push(daysAgo(0, 18,40), 'expense','e2', 600,  '地铁往返');
  /* 昨天 3 笔 */
  push(daysAgo(1, 9,20),  'expense','e9', 5000, '话费充值');
  push(daysAgo(1, 19,5),  'expense','e3', 19900,'洗衣液和纸巾');
  push(daysAgo(1, 12,20), 'expense','e1', 2800, '麻辣烫');
  /* 前天 3 笔（含一笔收入） */
  push(daysAgo(2, 21,0),  'expense','e4', 6800, '电影票两张');
  push(daysAgo(2, 10,0),  'income','i2', 28000, '周末兼职');
  push(daysAgo(2, 20,30), 'expense','e1', 8600, '和朋友吃火锅');
  /* 更早的零散记录，可能落到上月，保留下来 */
  push(daysAgo(4, 9,15),  'expense','e6', 4500, '感冒药');
  push(daysAgo(4, 14,0),  'none','n1', 50000, '转给爸妈');
  push(daysAgo(6, 16,20), 'expense','e5', 280000,'房租');
  push(daysAgo(7, 13,0),  'expense','e7', 12800,'技术书两本');
  push(daysAgo(8, 19,30), 'income','i4', 6600,  '生日红包');
  push(daysAgo(10,15,10), 'expense','e8', 30000, '同事结婚随礼');
  push(daysAgo(12,21,15), 'expense','e4', 9900, '剧本杀');
  push(daysAgo(14,14,0),  'expense','e3', 4500, '拖鞋');

  /* 历史月份：让趋势图有东西看 */
  function addMonthsAgo(n, day, type, cat, amt, note){
    var x=new Date(now.getFullYear(),now.getMonth()-n,day,12,0,0);
    if(x.getDate() !== day) return;
    S.records.push({
      id:'h'+x.getTime()+Math.floor(Math.random()*999),
      date:x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate()),
      type:type, catId:cat, amount:amt, note:note, ts:x.getTime()
    });
  }
  addMonthsAgo(1, 6,  'expense','e5', 280000,'房租');
  addMonthsAgo(1, 12, 'expense','e1', 68500, '日常吃饭');
  addMonthsAgo(1, 20, 'expense','e3', 43200, '换季衣服');
  addMonthsAgo(2, 8,  'expense','e5', 280000,'房租');
  addMonthsAgo(2, 18, 'expense','e1', 59600, '日常吃饭');
  addMonthsAgo(3, 5,  'expense','e5', 280000,'房租');
  addMonthsAgo(3, 22, 'expense','e4', 36000, '看演出');

  if(!S.budget) S.budget=350000;
  save(); UI.cursorMonth=curMonth(); UI.tab='detail'; render(); toast('示例数据已导入');
}

load(); render();

/* ---- PWA：注册 Service Worker，让 App 离线可用 ---- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function(){
    navigator.serviceWorker.register('sw.js').then(function(reg){
      // 发现新版本时立即接管
      reg.addEventListener('updatefound', function(){
        var worker = reg.installing;
        if(!worker) return;
        worker.addEventListener('statechange', function(){
          if(worker.state === 'installed' && navigator.serviceWorker.controller){
            worker.postMessage('skipWaiting');
          }
        });
      });
    }).catch(function(){
      // 注册失败不影响使用，只是没有离线缓存
    });
  });
}

/* ---- 从主屏幕快捷方式「记一笔」进来时，直接打开面板 ---- */
window.addEventListener('load', function(){
  try{
    var params = new URLSearchParams(location.search);
    if(params.get('action') === 'add'){
      setTimeout(function(){ openSheet(null); }, 260);
      // 清掉 query，避免刷新又弹一次
      history.replaceState(null, '', location.pathname);
    }
  }catch(e){}
});

/* ---- 防止 iOS 双击缩放 ---- */
var lastTouch = 0;
document.addEventListener('touchend', function(e){
  var now = Date.now();
  if(now - lastTouch <= 300){ e.preventDefault(); }
  lastTouch = now;
}, { passive: false });

})();