t=open('template.html',encoding='utf8').read()
for k,f in [('TRANSLIT','translit.js'),('CONTENT','content.js'),('CONTENT2','content2.js'),('CONTENT3','content3.js'),('CONTENT4','content4.js'),('CONTENT5','content5.js'),('CONTENT6','content6.js'),('CONTENT7','content7.js'),('CONTENT8','content8.js'),('CONTENT9','content9.js'),('CONTENT10','content10.js'),('CONTENT_CROSS','content_cross.js'),('CONTENT_HIDE','content_hide.js'),('CONTENT_CHALFIX','content_chalfix.js'),('CONTENT_CHALVY','content_chalvy.js'),('APP','app.js')]:
    t=t.replace('/*__%s__*/'%k, open(f,encoding='utf8').read().replace('</script','<\\/script'))
open('index.html','w',encoding='utf8').write(t)
print(len(t))
