"""PARCOURS SIMULÉS : « créer une organisation » (nom déjà pris compris) et « retirer un membre ». Vrais services et vrai code de la Bibliothèque, en copie isolée ; Google et Stripe sont FAUX.
Un résultat vert veut dire « simulé », jamais « vérifié en vrai ». Voir LISEZ-MOI.md."""
import base64,io,json,os,shutil,subprocess,sys,tarfile,tempfile,time,requests,sqlite3,re
R=os.path.dirname(os.path.abspath(__file__)); T=tempfile.mkdtemp(prefix='parcours-simules-'); K='cle-essai-'+os.urandom(8).hex(); H={'X-Service-Key':K}
DOSSIERS={'analyzor':os.environ.get('ANA','/home/ubuntu/analyzor'),'ledger_api':os.environ.get('LEDG','/home/ubuntu/ledger_api'),'subscriptions_api':os.environ.get('SUBS','/home/ubuntu/subscriptions_api'),'bibliotheque':os.environ.get('BIB','/home/ubuntu/projects/bibliotheque')}
def copie(nom):
    """Le code du commit en place, extrait par git dans le dossier temporaire : jamais de .env, de base ni de données, et rien n'est écrit dans le dossier en ligne."""
    d=DOSSIERS[nom]; c=T+'/code/'+nom; os.makedirs(c)
    tarfile.open(fileobj=io.BytesIO(subprocess.run(['git','-C',d,'archive','HEAD'],check=True,capture_output=True).stdout)).extractall(c,filter='data')
    print(nom,subprocess.run(['git','-C',d,'log','-1','--format=%h %cs'],check=True,capture_output=True,text=True).stdout.strip(),flush=True); return c
O='copro_essai_tilleuls'; J='application/json'
def ec(d,l,a,b,m): return f"{d} * {l}\n    {a}    {m:.2f} EUR\n    {b}    {-m:.2f} EUR\n\n"
BON=''.join(ec(f'2026/0{m}/05',f'Appel de fonds {m}','512000 Banque','450100 Copropriétaires',300) for m in range(1,7))+''.join(ec(f'2026/0{m}/20',f'Eau {m}','601000 Eau','512000 Banque',80) for m in range(1,7))
ESSAI=ec('2026/01/05','Essai','599999 A verifier','512000 Banque',999)
br=lambda t,u,c:json.dumps({'id':t.upper()+'-'+u,'uid':u,'type':t,'title':'SDC Les Tilleuls','owner':'org:'+O,'status':'Active','contenu':c})
seed=[{'id':'RACINE','name':'SDC Les Tilleuls','parent':None},{'id':'PRIVE','name':'Documents copropriétaires','parent':'RACINE'},{'id':'pv','name':'pv.pdf','parent':'PRIVE','mime':'application/pdf','data':'x'},
 {'id':'STR','name':'Structory','parent':'RACINE'},{'id':'jt','name':'journal.txt','parent':'STR','mime':'text/plain','data':BON},
 {'id':'org','name':'organisation_o1.json','parent':'STR','mime':J,'data':br('Organisation','o1',{'name':'SDC Les Tilleuls','joinPolicy':'restricted','module':'compta_copro','modules':['compta_copro']})},
 {'id':'usr','name':'user_u1.json','parent':'STR','mime':J,'data':br('User','u1',{'email':'syndic@example.org','role':'owner'})},
 {'id':'usr2','name':'user_u2.json','parent':'STR','mime':J,'data':br('User','u2',{'email':'conseil@example.org','role':'user'})},
 {'id':'REL','name':'releves','parent':'STR'}]+[{'id':f'r{i}','name':f'releve-{i:03}.pdf','parent':'REL','mime':'application/pdf','data':'x'} for i in range(5)]+[{'id':f'd{i}','name':f'doc-{i:03}.pdf','parent':'STR','mime':'application/pdf','data':'x'} for i in range(120)]
json.dump(seed,open(T+'/seed.json','w'))
L=T+'/ledger/orgs/'+O; os.makedirs(L); open(L+'/journal.ledger','w').write(BON); open(L+'/journal.txt','w').write(ESSAI); json.dump({'module':'compta_copro'},open(L+'/module.json','w'))
base={'PATH':os.environ['PATH'],'HOME':T,'PYTHONDONTWRITEBYTECODE':'1','R':R,'T':T,'LANG':'C.UTF-8','SERVICE_API_KEY':K,'SERVICE_API_KEYS':K,'SUBSCRIPTIONS_SERVICE_KEY':K,'ANALYZOR_URL':'http://127.0.0.1:18800','SUBSCRIPTIONS_URL':'http://127.0.0.1:18882','LEDGER_API_URL':'http://127.0.0.1:18880','REQUIRE_SESSION_TOKEN':'1','EXECUTOR_URL':'http://127.0.0.1:1','COEUR_COMPTABLE_DATA_DIR':T+'/ledger','DEMO_ORGS_FILE':T+'/rien.json','COEUR_COMPTABLE_DATA_DIR':T+'/ledger','MODULES_CONNUS_FILE':T+'/connus.json','MODULE_CACHE_TTL_SECONDS':'0','STRIPE_SECRET_KEY_TEST':'sk_test_factice','STRIPE_PRICE_ID_TIER_FREE':'p','STRIPE_PRICE_ID_TIER_PARTNER':'p',**{f'STRIPE_PRICE_ID_TIER_{t}':'p' for t in 'ABCD'},
 'ONEDRIVE_CLIENT_ID':'essai','ONEDRIVE_CLIENT_SECRET':'essai','OWNSTORAGE_TOKENS_KEY':base64.urlsafe_b64encode(os.urandom(32)).decode(),'GOOGLE_WEB_CLIENT_ID':'essai','GOOGLE_WEB_CLIENT_SECRET':'essai',
 'LOGIN_MAIL_CONFIG':T+'/mail.json','SESSION_2FA':'required','BILLING_FREE_SCOPE':'payer','SECOND_FACTOR_KEY':base64.urlsafe_b64encode(os.urandom(32)).decode()}   # second facteur comme en ligne : obligatoire, délai de grâce pour un nouveau compte
json.dump({'modules':{'default':{'from':'essai@structory.ai','host':'127.0.0.1','port':1,'user':'u','password':'p'}}},open(T+'/mail.json','w'))
P=[]; FAUX=1   # rouge tant que le scénario n'est pas allé au bout
A,LG,S='http://127.0.0.1:18800','http://127.0.0.1:18880','http://127.0.0.1:18882'
def res(n,ok,x=''): print(('OK     ' if ok else 'BLOQUE ')+n+(' : '+str(x) if x!='' else ''),flush=True)
def q(cmd): 
    r=requests.post(LG+'/api/ledger/query',json={'orgId':O,'query':cmd,'command':cmd},headers=H,timeout=30); return r
try:
    CODE={n:copie(n) for n in DOSSIERS}; BIB=CODE['bibliotheque']
    for r,s in (('analyzor','srv_analyzor'),('ledger_api','srv_ledger'),('subscriptions_api','srv_subs')):
        P.append(subprocess.Popen([f'/home/ubuntu/{r}/venv/bin/python',f'{R}/{s}.py'],env={**base,'W':CODE[r]},stdout=open(f'{T}/{s}.log','w'),stderr=subprocess.STDOUT))
    for u in (A,LG,S):
        for _ in range(80):
            try: requests.get(u+'/',timeout=2); break
            except Exception: time.sleep(.5)
        else: raise SystemExit('service absent '+u)
    exec(open(R+'/'+(sys.argv[1] if len(sys.argv)>1 else 'scenario.py')).read())
finally:
    for p in P: p.terminate()
    for p in P: p.wait(10)
    if FAUX:
        for n in sorted(os.listdir(T)):
            if n.endswith('.log'): print('---',n); print(open(T+'/'+n,errors='ignore').read()[-1500:])
    shutil.rmtree(T,ignore_errors=True)
sys.exit(1 if FAUX else 0)
