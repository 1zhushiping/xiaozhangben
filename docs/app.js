(function(){
'use strict';

var KEY = 'xiaozhangben.paper.v1';
var PALETTE = ['#2BC48A','#E0A340','#D9745F','#7FA8D9','#A78BD6','#8FBF6A','#E29BB0','#C9A227','#6FBFC4','#B08B6A'];

var DEFAULT_CATS = {
  expense:[{id:'e1',name:'餐饮',icon:'🍜'},{id:'e2',name:'交通',icon:'🚇'},{id:'e3',name:'购物',icon:'🛍'},{id:'e4',name:'娱乐',icon:'🎬'},{id:'e5',name:'居住',icon:'🏠'},{id:'e6',name:'医疗',icon:'💊'},{id:'e7',name:'学习',icon:'📖'},{id:'e8',name:'人情',icon:'🎁'},{id:'e9',name:'通讯',icon:'📮'},{id:'e10',name:'其他',icon:'📌'}],
  income:[{id:'i1',name:'工资',icon:'💰'},{id:'i2',name:'兼职',icon:'💼'},{id:'i3',name:'理财',icon:'📈'},{id:'i4',name:'红包',icon:'🧧'},{id:'i5',name:'退款',icon:'↩️'},{id:'i6',name:'其他',icon:'📌'}],
  none:[{id:'n1',name:'转账',icon:'🔄'},{id:'n2',name:'信用卡',icon:'💳'},{id:'n3',name:'借贷',icon:'🤝'},{id:'n4',name:'其他',icon:'📌'}]
};
var TYPE_LABEL = {expense:'支出',income:'收入',none:'不计入'};

var S = { records:[], cats:JSON.parse(JSON.stringify(DEFAULT_CATS)), budget:0 };
var UI = { tab:'detail', chartType:'expense', cursorMonth:'' };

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
      }
    }
  }catch(e){}
  if(!S.cats || !S.cats.expense) S.cats = JSON.parse(JSON.stringify(DEFAULT_CATS));
  UI.cursorMonth = curMonth();
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify({records:S.records,cats:S.cats,budget:S.budget})); }catch(e){ toast('保存失败'); } }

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
function catColor(t,id){ return PALETTE[catIdx(t,id)%PALETTE.length]; }
function catBg(t,id){
  var col = catColor(t,id);
  var h = col.replace('#','');
  var r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);
  return 'rgba('+r+','+g+','+b+',.13)';
}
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
  var A=amountSplit(exp);
  var html='<div class="overview"><div class="paper-card amt-card"><div class="tape"></div>'
    + '<div class="amt-top"><span class="dot"></span><span class="lb">'+monthLabel(ym)+' 总支出</span></div>'
    + '<div class="amt-num"><span class="cur">¥</span><span class="i">'+A.i+'</span><span class="f">.'+A.f+'</span></div>'
    + '<div class="amt-stats">'
    +   '<div class="st"><div class="k">本月收入</div><div class="v up">¥'+fmt(inc)+'</div></div>'
    +   '<div class="st"><div class="k">本月结余</div><div class="v">¥'+fmt(inc-exp)+'</div></div>'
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
          + '<div class="ico" style="background:'+catBg(r.type,r.catId)+'">'+c.icon+'</div>'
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
  order.sort(function(a,b){ return agg[b]-agg[a]; });

  var R=54, C=2*Math.PI*R, acc=0, segs='';
  order.forEach(function(id){
    var len=(agg[id]/total)*C, col=catColor(t,id);
    segs+='<circle cx="79" cy="79" r="'+R+'" fill="none" stroke="'+col+'" stroke-width="18" '
      + 'stroke-dasharray="'+Math.max(len-2.4,0.6)+' '+(C-len+2.4)+'" stroke-dashoffset="'+(-acc)+'" '
      + 'transform="rotate(-90 79 79)"></circle>';
    acc+=len;
  });
  html+='<div class="card paper-card"><div class="chart-wrap"><div class="donut">'
    + '<svg width="158" height="158" viewBox="0 0 158 158">'
    + '<circle cx="79" cy="79" r="'+R+'" fill="none" stroke="#F0E7D5" stroke-width="18"></circle>'
    + segs + '</svg>'
    + '<div class="donut-c"><div class="l">'+TYPE_LABEL[t]+'合计</div><div class="v">¥'+fmt(total)+'</div></div></div>'
    + '<div class="legend">';
  order.slice(0,5).forEach(function(id){
    html+='<div class="lg"><i style="background:'+catColor(t,id)+'"></i><span>'+esc(catById(t,id).name)+'</span>'
      + '<b>'+Math.round(agg[id]/total*100)+'%</b></div>';
  });
  if(order.length>5) html+='<div class="lg"><i style="background:#DDD2BF"></i><span>其他 '+(order.length-5)+' 类</span><b>·</b></div>';
  html+='</div></div></div>';

  html+='<div class="card paper-card"><div class="card-t"><h4>分类排行</h4><span>共 '+list.length+' 笔</span></div><div class="rank">';
  var topAmount = agg[order[0]] || 1;   /* 排行条按最大值归一化，最长的那条占满 */
  order.forEach(function(id){
    var c=catById(t,id), col=catColor(t,id);
    var pct=Math.round(agg[id]/total*100);          /* 占比：给右边百分比用 */
    var barW=Math.max(4, Math.round(agg[id]/topAmount*100));  /* 条长：相对最大值 */
    html+='<div class="rank-row"><div class="ico" style="background:'+catBg(t,id)+'">'+c.icon+'</div>'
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
      + '<div class="tb'+(m===ym?' now':'')+'" style="height:'+h+'px"></div>'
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
}

/* ---------- 我的 + 小组件预览 ---------- */
function renderMine(){
  var total=S.records.length;
  var html='<div class="mine-list paper-card">'
    + '<div class="mi" id="setBudget"><div class="mic">🎯</div><div class="mit">本月预算</div>'
    + '<div class="miv">'+(S.budget>0?'¥'+fmt(S.budget):'未设置')+'</div><div class="arw">›</div></div>'
    + '<div class="mi" id="setCats"><div class="mic">🏷</div><div class="mit">分类管理</div>'
    + '<div class="miv">'+(S.cats.expense.length+S.cats.income.length+S.cats.none.length)+' 个</div><div class="arw">›</div></div>'
    + '</div>';

  /* 小组件 */
  html+='<div class="wg-sec"><div class="wg-h"><h4>桌面小组件</h4><span>今日花费 + 最近几笔</span></div>'
    + '<div class="wg-wall">' + widgetHTML() + '</div>'
    + '<div class="wg-note">小 / 中 / 大 三种尺寸</div></div>';

  html+='<div class="mine-list paper-card" style="margin-top:16px">'
    + '<div class="mi" id="importWx"><div class="mic" style="background:#E9F7F0">🔄</div>'
    + '<div class="mit">从微信账单同步</div><div class="miv">导入 CSV</div><div class="arw">›</div></div>'
    + '<div class="mi" id="exportCsv"><div class="mic">📤</div><div class="mit">导出 CSV</div>'
    + '<div class="miv">'+total+' 笔</div><div class="arw">›</div></div>'
    + '<div class="mi" id="clearAll"><div class="mic" style="background:#FBEBE8">🗑</div>'
    + '<div class="mit" style="color:var(--red)">清空所有数据</div><div class="arw">›</div></div>'
    + '</div>';

  /* 同步说明 */
  html+='<div class="tip" style="text-align:left;background:rgba(255,253,248,.6);border-radius:12px;padding:12px 14px;margin:14px 18px">'
    + '<b style="color:var(--ink);font-size:11.5px">关于「同步」的实话</b><br><br>'
    + '微信没有开放个人账单的实时接口，任何 App 都读不到你钱包里的流水。<br>'
    + '唯一可行的路是导入微信导出的账单文件：<br><br>'
    + '微信 → 我 → 服务 → 钱包 → 账单 → 右上角「···」→ 账单下载<br>'
    + '→ 选「用于个人对账」→ 选时间范围 → 填邮箱 → 验证身份<br>'
    + '→ 邮件里收 CSV（压缩包，解压密码会发到微信支付公众号）<br><br>'
    + '单次最多几个月，想看一整年就分几次导，重复导入不会重复记账。'
    + '</div>';

  html+='<div class="mine-list paper-card">'
    + '<div class="mi"><div class="mic">🔒</div><div class="mit">数据存储</div><div class="miv">仅本机</div></div>'
    + '<div class="mi"><div class="mic">📦</div><div class="mit">小账本</div><div class="miv">v1.0</div></div>'
    + '</div>';

  html+='<div class="tip">所有账目只留在这台设备的本地存储里，<br>不上传、不联网。<br>'
    + '账目与小组件通过 App Group 共享同一份数据。</div>';

  var sc=document.getElementById('scroller');
  sc.innerHTML=html;
  document.getElementById('setBudget').onclick=editBudget;
  document.getElementById('setCats').onclick=openCats;
  document.getElementById('importWx').onclick=openImport;
  document.getElementById('exportCsv').onclick=exportCsv;
  document.getElementById('clearAll').onclick=clearAll;
}

function widgetHTML(){
  var tdy=todayStr();
  var todayRecs=S.records.filter(function(r){ return r.date===tdy; });
  var todayExp=sumBy(todayRecs,'expense');
  var ym=curMonth();
  var mExp=sumBy(recordsOfMonth(ym),'expense');
  var rec=S.records.filter(function(r){ return r.type!=='none'; }).sort(function(a,b){
    if(a.date===b.date) return b.ts-a.ts; return a.date<b.date?1:-1;
  }).slice(0,3);
  var A=amountSplit(todayExp);
  var monPct = S.budget>0 ? Math.min(100,Math.round(mExp/S.budget*100)) : 0;

  function ri(r){
    var c=catById(r.type,r.catId);
    var sign = r.type==='expense'?'':(r.type==='income'?'+':'');
    var cls = r.type==='income'?' inc':'';
    return '<div class="wg-ri"><div class="e">'+c.icon+'</div><div class="n">'+esc(c.name)+'</div>'
      + '<div class="a'+cls+'">'+sign+'¥'+fmt(r.amount)+'</div></div>';
  }
  var listHtml = rec.length ? rec.map(ri).join('')
    : '<div class="wg-ri"><div class="n" style="color:var(--ink3)">今天还没有记录</div></div>';

  var out='';
  /* 小号 */
  out+='<div class="wg wg-s">'
    + '<div class="zl" style="flex:1;display:flex;flex-direction:column;justify-content:space-between;width:100%">'
    +   '<div><div class="wg-hd"><span class="lb">今日支出</span><span class="mc">'+ (+tdy.split('-')[1])+'/'+(+tdy.split('-')[2]) +'</span></div>'
    +     '<div class="wg-amt" style="margin-top:9px"><span class="c">¥</span><span class="v">'+A.i+'</span><span class="d">.'+A.f+'</span></div>'
    +     '<div class="wg-sub">'+todayRecs.length+' 笔记录</div></div>'
    +   '<div><div class="tx" style="display:flex;justify-content:space-between;font-size:8.5px;color:var(--ink2);margin-bottom:4px">'
    +     '<span>本月 ¥'+fmtShort(mExp)+'</span><span>'+(S.budget>0?monPct+'%':'—')+'</span></div>'
    +     '<div class="tk" style="height:4px;border-radius:3px;background:#EDE3D1;overflow:hidden">'
    +     '<div class="fl" style="height:100%;background:var(--mint);border-radius:3px;width:'+monPct+'%"></div></div></div>'
    + '</div>'
    + '</div>';
  /* 中号 */
  out+='<div class="wg wg-m">'
    + '<div class="zl" style="flex:none;width:132px;display:flex;flex-direction:column;justify-content:space-between">'
    +   '<div><div class="wg-hd"><span class="lb">今日支出</span></div>'
    +   '<div class="wg-amt m" style="margin-top:9px"><span class="c">¥</span><span class="v">'+A.i+'</span><span class="d">.'+A.f+'</span></div>'
    +   '<div class="wg-sub">'+todayRecs.length+' 笔 · '+weekday(tdy)+'</div></div>'
    +   '<div class="wg-bud"><div class="tx"><span>本月预算</span><span>'+(S.budget>0?monPct+'%':'未设')+'</span></div>'
    +   '<div class="tk" style="margin-top:3px"><div class="fl" style="width:'+monPct+'%"></div></div></div>'
    + '</div>'
    + '<div class="vdiv"></div>'
    + '<div class="wg-recent"><div class="rh">最近记录</div>'+listHtml+'</div>'
    + '</div>';
  /* 大号 */
  out+='<div class="wg wg-l">'
    + '<div class="zl"><div class="wg-today">'
    +   '<div><div class="wg-hd"><span class="lb">今日支出</span></div>'
    +   '<div class="wg-amt m" style="margin-top:7px"><span class="c">¥</span><span class="v">'+A.i+'</span><span class="d">.'+A.f+'</span></div>'
    +   '<div class="wg-sub">'+todayRecs.length+' 笔 · '+weekday(tdy)+'</div></div>'
    +   '<div style="text-align:right"><div class="wg-hd" style="justify-content:flex-end"><span class="lb">本月</span></div>'
    +   '<div class="wg-amt" style="margin-top:7px;justify-content:flex-end"><span class="c" style="font-size:11px">¥</span><span class="v" style="font-size:22px">'+fmt(mExp)+'</span></div></div>'
    + '</div></div>'
    + '<div class="zl" style="margin-top:10px;border-top:1px dashed rgba(60,51,43,.10);padding-top:8px">'
    +   '<div class="rh">最近记录</div>'+listHtml
    + '</div>'
    + '</div>';
  return out;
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
document.getElementById('mNext').onclick=function(){ var n=monthAdd(UI.cursorMonth,1); if(n>curMonth()) return; UI.cursorMonth=n; render(); };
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
    return '<div class="cat'+on+'" data-cid="'+c.id+'"><div class="ci">'+c.icon+'</div><div class="cn">'+esc(c.name)+'</div></div>';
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
}
function closeSheet(){
  mask.classList.remove('open'); sheet.classList.remove('open');
  if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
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
    if(r){ r.type=E.type; r.catId=E.catId; r.amount=cents; r.note=E.note; r.date=E.date; }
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
function closeDlg(v){ dlg.classList.remove('open'); if(dlgResolve){ var f=dlgResolve; dlgResolve=null; f(v); } }
function askConfirm(title,text,okLabel){
  document.getElementById('dlgTitle').textContent=title;
  var p=document.getElementById('dlgText'); p.style.display=text?'block':'none'; p.textContent=text||'';
  document.getElementById('dlgInput').style.display='none';
  document.getElementById('dlgBtns').innerHTML='<div id="dCancel">取消</div><div class="'+(okLabel==='删除'?'dgr':'pri')+'" id="dOk">'+(okLabel||'确定')+'</div>';
  dlg.classList.add('open');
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
  dlg.classList.add('open');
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
function openCats(){
  document.getElementById('dlgTitle').textContent='分类管理';
  document.getElementById('dlgText').style.display='none';
  document.getElementById('dlgInput').style.display='none';
  document.getElementById('dlgBtns').innerHTML='<div class="pri" id="cmClose">完成</div>';
  dlg.classList.add('open');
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
      return '<div class="cm-row"><div class="ci">'+c.icon+'</div><span>'+esc(c.name)+'</span><div class="x" data-del="'+c.id+'">✕</div></div>';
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
/* ============ 微信账单导入 ============ */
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

/* 解析金额：去 ¥、逗号、空格 */
function parseMoney(s){
  if(s===null||s===undefined) return 0;
  var t=String(s).replace(/[¥￥,\s]/g,'').replace(/元$/,'');
  var n=parseFloat(t);
  if(isNaN(n)) return 0;
  return Math.round(Math.abs(n)*100);
}

/* 微信交易类型 → 我们的分类 */
function mapWxCategory(tradeType, counterparty, product){
  var t=(tradeType||'')+' '+(counterparty||'')+' '+(product||'');
  function hit(arr){ for(var i=0;i<arr.length;i++) if(t.indexOf(arr[i])!==-1) return true; return false; }
  if(hit(['餐饮','美团','饿了么','外卖','肯德基','麦当劳','星巴克','瑞幸','咖啡','餐厅','饭店','food','奶茶','烧烤','火锅'])) return 'e1';
  if(hit(['地铁','公交','滴滴','打车','出租车','高铁','火车','机票','航空','加油','停车','ETC','共享单车','哈啰','青桔'])) return 'e2';
  if(hit(['京东','淘宝','天猫','拼多多','超市','便利店','商场','购物','唯品会','苏宁','小米','苹果','服饰','优衣库'])) return 'e3';
  if(hit(['电影','游戏','视频','音乐','娱乐','剧本','KTV','演出','门票','腾讯视频','爱奇艺','B站','哔哩'])) return 'e4';
  if(hit(['房租','物业','水费','电费','燃气','租金','住房','链家','自如'])) return 'e5';
  if(hit(['医院','药','诊所','挂号','体检','医疗','口腔','眼科'])) return 'e6';
  if(hit(['书店','图书','课程','学费','教育','培训','得到','知乎'])) return 'e7';
  if(hit(['红包','礼','喜','寿','转账给'])) return 'e8';
  if(hit(['话费','流量','充值','中国移动','中国联通','中国电信'])) return 'e9';
  if(hit(['工资','薪','奖金'])) return 'i1';
  if(hit(['兼职','劳务','稿费'])) return 'i2';
  if(hit(['理财','基金','收益','利息','零钱通'])) return 'i3';
  if(hit(['退款','退货'])) return 'i5';
  return 'e10';
}

function parseWxBill(text){
  /* 去 BOM */
  text = text.replace(/^\uFEFF/, '');
  var lines = text.split(/\r\n|\n|\r/);
  var headerIdx = -1;
  for(var i=0;i<Math.min(lines.length,40);i++){
    if(lines[i].indexOf('交易时间') !== -1 && lines[i].indexOf('收/支') !== -1){
      headerIdx = i; break;
    }
  }
  if(headerIdx === -1) return {ok:false, err:'没找到表头。确认导出的是「微信支付账单」CSV 文件。'};

  var header = parseCsvLine(lines[headerIdx]).map(function(h){
    return h.replace(/^\uFEFF/,'').replace(/\s/g,'');
  });
  function col(names){
    for(var n=0;n<names.length;n++){
      var idx = header.indexOf(names[n]);
      if(idx !== -1) return idx;
    }
    /* 模糊匹配 */
    for(var k=0;k<header.length;k++){
      for(var n2=0;n2<names.length;n2++){
        if(header[k].indexOf(names[n2]) !== -1) return k;
      }
    }
    return -1;
  }
  var C = {
    time:    col(['交易时间','时间']),
    type:    col(['交易类型']),
    who:     col(['交易对方','对方']),
    prod:    col(['商品','商品说明']),
    io:      col(['收/支','收支']),
    amount:  col(['金额(元)','金额']),
    pay:     col(['支付方式']),
    status:  col(['当前状态','状态']),
    orderNo: col(['交易单号']),
    note:    col(['备注'])
  };
  if(C.time === -1 || C.amount === -1 || C.io === -1){
    return {ok:false, err:'缺少必要列（交易时间 / 收/支 / 金额）。'};
  }

  var parsed = [];
  for(var r=headerIdx+1; r<lines.length; r++){
    var line = lines[r];
    if(!line || !line.trim()) continue;
    var f = parseCsvLine(line);
    var ioTxt = (f[C.io]||'').replace(/\s/g,'');
    if(ioTxt.indexOf('收入')===-1 && ioTxt.indexOf('支出')===-1) continue; /* 跳过空白/汇总行 */
    var timeRaw = (f[C.time]||'').trim();
    var m = timeRaw.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if(!m) continue;
    var date = m[1]+'-'+pad(+m[2])+'-'+pad(+m[3]);
    var hm = timeRaw.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    var ts = new Date(+m[1], +m[2]-1, +m[3], hm?+hm[1]:12, hm?+hm[2]:0, hm&&hm[3]?+hm[3]:0).getTime();

    var status = (f[C.status]||'').trim();
    var isRefund = /已全额退款|已退款|退款成功/.test(status);
    var type = ioTxt.indexOf('收入')!==-1 ? 'income' : 'expense';
    var tradeType = (f[C.type]||'').trim();
    var who = (f[C.who]||'').trim();
    var prod = (f[C.prod]||'').trim();
    var note = (f[C.note]||'').trim();

    /* 转账/信用卡还款/理财通 这类不计入收支
     注意：收款方是「公司财务」之类的工资转账不能算中性，要看商品/备注 */
    var isNeutral = /信用卡还款|亲情卡|零钱提现|零钱充值|理财通|买入|卖出/.test(tradeType)
                 || /信用卡还款/.test(who)
                 || (/^转账$/.test(tradeType) && !/工资|薪|奖金|劳务|报销/.test(prod + note + who));
    var recType = isNeutral ? 'none' : type;

    var catId;
    if(recType === 'expense') catId = mapWxCategory(tradeType, who, prod);
    else if(recType === 'income') catId = 'i6';
    else catId = 'n1';

    /* 收入细分 */
    if(recType === 'income'){
      if(/红包/.test(tradeType+who+prod)) catId = 'i4';
      else if(/退款|退货/.test(tradeType+prod)) catId = 'i5';
      else if(/工资|薪|奖金/.test(prod+who+note)) catId = 'i1';
      else if(/理财|收益|利息/.test(tradeType+prod)) catId = 'i3';
      else if(/兼职|劳务/.test(prod)) catId = 'i2';
    }

    /* 备注优先用商品名，其次对方 */
    var finalNote = (prod || who || note).replace(/\s+/g,' ').trim();
    if(finalNote.length > 20) finalNote = finalNote.slice(0,20);

    var orderNo = (f[C.orderNo]||'').trim().replace(/^["']|["']$/g,'').replace(/\s/g,'');
    parsed.push({
      wxKey: orderNo || ('wx'+ts+f[C.amount]),
      date: date, ts: ts, type: recType,
      catId: catId, amount: parseMoney(f[C.amount]),
      note: finalNote, refunded: isRefund,
      raw: {tradeType:tradeType, who:who, status:status, pay:(f[C.pay]||'').trim()}
    });
  }
  return {ok:true, rows:parsed, headerIdx:headerIdx};
}

function openImport(){
  document.getElementById('dlgTitle').textContent='从微信账单同步';
  document.getElementById('dlgText').style.display='none';
  document.getElementById('dlgInput').style.display='none';
  document.getElementById('dlgBtns').innerHTML='<div id="imCancel">取消</div><div class="pri" id="imPick">选择文件</div>';
  dlg.classList.add('open');
  var boxEl=dlg.querySelector('.dlg-box');
  boxEl.style.width='330px';

  var old=document.getElementById('imWrap'); if(old) old.remove();
  var wrap=document.createElement('div'); wrap.id='imWrap';
  wrap.innerHTML='<div style="padding:0 18px 16px;text-align:left;font-size:11.5px;line-height:1.85;color:var(--ink2)">'
    + '<div style="background:rgba(43,196,138,.07);border-radius:10px;padding:11px 12px;margin-bottom:12px">'
    + '<b style="color:var(--ink)">微信 → 我 → 服务 → 钱包 → 账单</b><br>'
    + '右上角「···」→ 账单下载 → 用于个人对账<br>'
    + '选时间 → 填邮箱 → 验证身份<br>'
    + '邮件收压缩包，解压后拿 CSV 导进来</div>'
    + '<div id="imStatus" style="color:var(--ink3)">支持微信支付账单 CSV，自动按交易单号去重。</div>'
    + '</div>'
    + '<input type="file" id="imFile" accept=".csv,.txt,text/csv" style="display:none">';
  boxEl.insertBefore(wrap, document.getElementById('dlgBtns'));

  document.getElementById('imFile').onchange=function(e){
    var f=e.target.files[0]; if(!f) return;
    var rd=new FileReader();
    rd.onload=function(){
      var res = parseWxBill(String(rd.result));
      if(!res.ok){ document.getElementById('imStatus').innerHTML='<span style="color:var(--red)">'+res.err+'</span>'; return; }
      confirmImport(res.rows, f.name);
    };
    rd.readAsText(f, 'UTF-8');
  };
  document.getElementById('imPick').onclick=function(){ document.getElementById('imFile').click(); };
  document.getElementById('imCancel').onclick=function(){ wrap.remove(); boxEl.style.width=''; closeDlg(null); };
}

function confirmImport(rows, fileName){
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

  st.innerHTML = '解析到 <b style="color:var(--ink)">'+rows.length+'</b> 笔流水<br>'
    + '新增 <b style="color:var(--mint-d)">'+fresh.length+'</b> 笔'
    + (dup?'　跳过重复 '+dup+' 笔':'')
    + (refunded.length?'　已退款 '+refunded.length+' 笔':'')+'<br>'
    + '日期范围 '+range+'<br>'
    + '支出 ¥'+fmt(exp)+'　收入 ¥'+fmt(inc);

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
        note:r.note, date:r.date, ts:r.ts, wxKey:r.wxKey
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
    if(d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth()) return;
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
  push(daysAgo(2, 10,0),  'income','i2', 420000,'周末兼职');
  push(daysAgo(2, 20,30), 'expense','e1', 8600, '和朋友吃火锅');
  /* 更早的零散记录，超出本月会自动跳过 */
  push(daysAgo(4, 9,15),  'expense','e6', 4500, '感冒药');
  push(daysAgo(4, 14,0),  'none','n1', 50000, '转给爸妈');
  push(daysAgo(6, 16,20), 'expense','e5', 280000,'房租');
  push(daysAgo(7, 13,0),  'expense','e7', 12800,'技术书两本');
  push(daysAgo(8, 19,30), 'income','i4', 20000, '生日红包');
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

/* sync-test-marker-v2 */
})();