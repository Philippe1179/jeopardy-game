# Turns the text on screen into text the voice reads correctly.
import re
from num2words import num2words
FIX=[('Y.M.C.A.','why em see ay'),('E.T.','ee tee'),('mc²','m c squared'),('NAACP','en double ay see pee'),('7UP','Seven Up'),('Nineteen Eighty-Four (1984)','Nineteen Eighty-Four'),(' = ',' equals '),('H₂O','H two O'),('−','minus '),(' + ',', plus '),
('Mr. ','Mister '),('Mrs. ','Missus '),('Dr. ','Doctor '),('T. rex','T rex'),('Wile E. ','Wile E '),('Elizabeth II','Elizabeth the Second'),('World War II','World War Two'),('World War I','World War One'),(' # ',' hash '),('a.m.','ay em'),('p.m.','pee em')]
def year(m):
    y=int(m[1]);w=num2words(y,to='year')
    if m[2]:return re.sub('y$','ies',w) if w.endswith('y') else (w+'s')
    return w
def spoken(t):
    for a,b in FIX:t=t.replace(a,b)
    t=re.sub(r'\bSt\. ','Saint ',t)
    t=re.sub(r'\b([A-Z])\. (?=[A-Z])',r'\1 ',t)
    t=re.sub(r'\$([\d,.]*\d)( million| billion)?',lambda m:m[1]+(m[2] or '')+' dollars',t)
    t=re.sub(r'(?<![\d,.])(10[1-9]\d|1[1-9]\d\d|20\d\d)(s)?(?!\d|,\d)',year,t)
    return re.sub(r'\b(\d)0s\b',lambda m:num2words(int(m[1])*10)[:-1]+'ies',t)
# Corrections in the voice's own sound alphabet, for words it gets wrong.
SOUND=[('ɡleɪbˈɛlə','ɡləbˈɛlə'),('bˈɔːɹbɔːɹˌɪɡməs','bˌɔːɹbəɹˈɪɡməs'),('bˈɜːdʒ kˈɑːlɪfə','bˈɜːdʒ kəlˈiːfə'),('lˌæ pˈæz','lˌɑː pˈɑːz'),('ˈɛtʃɪdnə','ɪkˈɪdnə'),('ɹˈeɪkdʒɐvˌɪk','ɹˈeɪkjəvˌɪk'),('kˈæpseɪsˌɪn','kæpsˈeɪəsɪn'),('pˈɛtɹɪtʃɚ','pˈɛtɹɪkˌɔːɹ'),('bˈeɪkəl','baɪkˈɑːl'),('ˈɛlˈɔːɹeɪəl','lˌɔːɹiˈæl'),
('ɡˈɑːɹʃə mˈɑːɹkɛz','ɡɑːɹsˈiːə mˈɑːɹkɛz'),('mˈɔːnə kˈiː','mˈaʊnə kˈeɪə'),('oʊmˈæn','oʊmˈɑːn'),('dˈʌbəl ˈaɪ sˈiː','dˈʌbəl ˈeɪ sˈiː'),('ˈɛm sˈiː ˈaɪ','ˈɛm sˈiː ˈeɪ'),('ˈʌfɪzi','uːfˈiːtsi'),('sˈeɪn ','sˈɛn '),('sˈeɪn.','sˈɛn.'),('sˈeɪn?','sˈɛn?')]
def sounds(t,tokenizer):
    s=spoken(t);p=tokenizer.phonemize(s,'en-us')
    if re.search(r'\bAu\b',t):p=p.replace(tokenizer.phonemize('Au','en-us').strip(),'ˌeɪ jˈuː')
    for a,b in SOUND:p=p.replace(a,b)
    return s,p
