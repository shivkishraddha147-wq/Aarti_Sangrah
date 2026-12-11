t=open('template.html',encoding='utf8').read()
for k,f in [('TRANSLIT','translit.js'),('CONTENT','content.js'),('CONTENT2','content2.js'),('APP','app.js')]:
    t=t.replace('/*__%s__*/'%k, open(f,encoding='utf8').read().replace('</script','<\\/script'))
open('index.html','w',encoding='utf8').write(t)
print(len(t))
