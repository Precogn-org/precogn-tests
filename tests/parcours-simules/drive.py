"""Faux Drive : seul ce qui est sous une racine PARTAGÉE est visible ; 100 résultats par page ; créer un FICHIER est refusé (quota), créer un dossier est permis."""
import re, json, os, time
LAT=float(os.environ.get('LAT','0'))
F='application/vnd.google-apps.folder'
N={}
def add(i,name,parent,mime=F,data=b'',share=False): N[i]={'id':i,'name':name,'parents':[parent] if parent else [],'mimeType':mime,'data':data,'share':share,'trashed':False}
class Err(Exception):
    def __init__(s,st): super().__init__('http %s'%st); s.resp=type('R',(),{'status':st})()
def vis(i):
    while i in N:
        if N[i]['share']: return True
        i=(N[i]['parents'] or [None])[0]
    return False
def out(n): return {k:([p for p in n['parents'] if vis(p)] if k=='parents' else n[k]) for k in ('id','name','mimeType','parents')}|{'webViewLink':'https://x/'+n['id'],'size':len(n['data'])}
class Q:
    def __init__(s,f): s.f=f
    def execute(s):
        time.sleep(LAT); return s.f()
class Files:
    def list(s,q='',fields='',pageSize=100,pageToken=None,**k):
        def f():
            m=re.search(r"'([^']+)' in parents",q); t=re.search(r"fullText contains '(.*?)'",q)
            r=[n for n in N.values() if vis(n['id']) and not n['trashed'] and ((m and m.group(1) in n['parents']) or (t and t.group(1).encode() in n['data']))]
            if m and "mimeType = '" in q: r=[n for n in r if n['mimeType']==re.search(r"mimeType = '([^']+)'",q).group(1)]
            a=int(pageToken or 0); o={'files':[out(n) for n in r[a:a+pageSize]]}
            if a+pageSize<len(r): o['nextPageToken']=str(a+pageSize)
            return o
        return Q(f)
    def get(s,fileId,**k):
        def f():
            if not vis(fileId): raise Err(404)
            return out(N[fileId])
        return Q(f)
    def get_media(s,fileId):
        def f():
            if not vis(fileId): raise Err(404)
            return N[fileId]['data']
        return Q(f)
    def update(s,fileId,media_body=None,body=None):
        def f():
            if not vis(fileId): raise Err(404)
            if media_body is not None: N[fileId]['data']=media_body.getbytes(0,media_body.size())
            N[fileId].update(body or {}); return {}
        return Q(f)
    def create(s,body=None,media_body=None,fields=''):
        def f():
            if body['mimeType']!=F: raise Err(403)
            i='n%d'%len(N); add(i,body['name'],body['parents'][0]); return {'id':i}
        return Q(f)
class Svc:
    def files(s): return Files()
