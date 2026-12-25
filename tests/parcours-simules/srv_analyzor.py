import sys,os,json; sys.path.insert(0,os.environ['R']); import garde
W=os.environ['W']; os.chdir(W); sys.path[:0]=[W,os.environ['R']]
import drive, connector_ownstorage as c
c._get_service=lambda:drive.Svc()
S=json.load(open(os.environ['T']+'/seed.json'))
for n in S: drive.add(n['id'],n['name'],n['parent'],n.get('mime',drive.F),n.get('data','').encode(),n.get('share',False))
import docling_registry as d
d._REGISTRY_PATH=os.environ['T']+'/reg.json'; d._ANALYSES_PATH=os.environ['T']+'/an.json'
import main, uvicorn
main._GATEWAY_BASES={'subs':'http://127.0.0.1:18882','ledger':'http://127.0.0.1:18880'}   # adresses en dur dans main.py
import sheet_addon
sheet_addon.authenticate=lambda request: request.headers['x-essai-email']   # identité Google simulée ; tout le reste est le vrai code
@main.app.post('/_essai')
async def essai(p: dict):
    n=drive.N[p['id']]
    if 'share' in p: n['share']=p['share']
    if 'data' in p: n['data']=p['data'].encode()
    return {'data':n['data'].decode(errors='ignore')}
@main.app.post('/_index')   # ce que fait entretenir_caches() toutes les 5 h et à chaque démarrage
async def index_():
    import bricks, config_resolver
    config_resolver.racines_organisations=lambda:[]
    bricks._rebuild_email_index(force=True); return {'n':sum(map(len,bricks._email_index['index'].values()))}
from fastapi.responses import JSONResponse
@main.app.post('/_drive')   # le Drive de CHAQUE personne : elle n'y voit que ses propres dossiers
async def drive_(p: dict):
    qui='MonDrive:'+p['qui']
    if qui not in drive.N: drive.add(qui,'Mon Drive',None)
    def racine(i):
        while drive.N[i]['parents']: i=drive.N[i]['parents'][0]
        return i
    i=p.get('id') or p.get('parent')
    if i not in drive.N or racine(i)!=qui: return JSONResponse({'e':'inaccessible'},status_code=404)
    n=drive.N[i]; op=p['op']
    if op in('dossier','fichier'):
        j='d%d'%len(drive.N); drive.add(j,p['name'],i,drive.F if op=='dossier' else 'text/plain',(p.get('data') or '').encode()); n=drive.N[j]
    elif op=='partager': n['share']=True
    elif op=='corbeille': n['trashed']=True
    elif op=='ecrire': n['data']=p['data'].encode()
    elif op=='liste': return [{'id':x['id'],'name':x['name'],'dossier':x['mimeType']==drive.F,'mimeType':x['mimeType']} for x in drive.N.values() if i in x['parents'] and not x['trashed']]
    return {'id':n['id'],'name':n['name'],'data':n['data'].decode(errors='ignore'),'mimeType':n['mimeType']}
uvicorn.run(main.app,host='127.0.0.1',port=18800,log_level='error')
