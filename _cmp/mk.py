# 把纸质版也做成可截图的（数据已在 index.html 内置示例）
import shutil
shutil.copy('docs/index.html','_cmp/paper.html')
html = open('_cmp/paper.html', encoding='utf-8').read()
inject = """
<script>
window.addEventListener('load', function(){
  setTimeout(function(){
    var d=document.getElementById('loadDemo'); if(d) d.click();
  }, 500);
});
</script>
</body>"""
open('_cmp/paper.html','w',encoding='utf-8').write(html.replace('</body>', inject))
print('ok')
