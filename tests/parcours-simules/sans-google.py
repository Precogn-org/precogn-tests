# Exécuté par parcours.py sans-google.py. Une personne INCONNUE, sans compte Google, dans un vrai navigateur : e-mail -> lien -> organisation -> « Choisis où ranger tes données ». Tout est fictif ; l'envoi du courriel est FAUX.
SITE=os.environ.get('SITE','/home/ubuntu/projects/sites-internet'); rate=[]
def dit(nom,ok,x=''): print(('  ✓ ' if ok else '  ✗ ')+nom+('' if ok else '   ← '+str(x)[:400]),flush=True); ok or rate.append(nom)
subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=structory.ai','-keyout',T+'/c.key','-out',T+'/c.crt'],check=True,capture_output=True)
P.append(subprocess.Popen(['node',R+'/srv_site.mjs'],env={**os.environ,'SITE':SITE,'T':T,'K':K},stdout=open(T+'/srv_site.log','w'),stderr=subprocess.STDOUT))
def sub(route,**j): return requests.post(S+route,json=j,headers=H,timeout=30).json()
for o in('structory','jdb','suivre_mes_comptes','comptacopro','green'): sub('/api/org/register',orgId=o,name=o,ownerUid=sub('/api/account/upsert',email='maison@example.org')['user']['uid'])
sys.path.insert(0,CODE['subscriptions_api']); import totp
CAP=os.environ.get('CAPTURES') or T+'/captures'; os.makedirs(CAP,exist_ok=True)
def navigateur(etape,**p):
    r=subprocess.run(['node',R+'/navigateur.cjs',etape,json.dumps({**p,'T':T,'CAP':CAP})],capture_output=True,text=True,timeout=170,env={**os.environ,'NODE_PATH':os.environ.get('NODE_PATH','/home/ubuntu/precogn-tests/node_modules')})
    try: return json.loads(r.stdout.strip().splitlines()[-1])
    except Exception: return {'exception':(r.stdout+r.stderr)[-700:]}
def lire(route,**q): return requests.get(S+route,params=q,headers=H,timeout=20).json()
def chez_nous(org):
    if not org: return ['aucune organisation']
    trouve=[os.path.join(d,f).replace(T,'') for racine in (T+'/ledger',T+'/code',T+'/mir') for d,ds,fs in os.walk(racine) for f in ds+fs if org in f]
    return trouve+(['annuaire'] if org in requests.get(A+'/api/docling/orgs',headers=H,timeout=20).json()['orgs'] else [])
for langue,qui,nom,ecran in (('fr','ines@example.org','Ferme des Tilleuls','téléphone'),('en','noor@example.org','Harbour Books','ordinateur')):
    print(f'\nINCONNU, SANS GOOGLE — {langue}, {ecran}')
    n=navigateur('inconnu',langue=langue,email=qui,nom=nom,telephone=ecran=='téléphone'); org=n.get('orgId')
    for cle,phrase in (('depart','depuis la page du module, « Créer mon organisation » reste sur structory.ai'),('sansGoogle','aucune page de Google, à aucun moment'),('courriel','le lien de connexion arrive dans la bonne langue (envoi simulé)'),('retour','le lien ramène sur la page, connecté'),
                       ('creee','l\'organisation est créée, la page dit « Choisis où ranger tes données »'),('liste','« Mes organisations » la montre au même endroit'),('ouvrir','ouvrir le module ramène à ce choix, jamais une erreur'),('recharge','page rechargée : même état, aucune en double'),('mise','rien ne dépasse de l\'écran, aucune erreur dans la page')):
        dit(phrase,n.get(cle) is True,n)
    u=sub('/api/account/upsert',email=qui)['user']['uid']; mes=lire('/api/account/orgs',uid=u)['orgs']; prof=lire('/api/org/profile',orgId=org).get('org') or {}
    dit('Subscription : une seule organisation, sans storage, elle en est propriétaire',[(o['org_id'],o['role'],o.get('storage')) for o in mes]==[(org,'owner','none')],mes)
    dit('Subscription : elle est visible parmi les membres',[(m['email'],m['role']) for m in prof.get('members',[])]==[(qui,'owner')],prof)
    J=sub('/api/auth/session-for-verified-email',email=qui,emailVerified=True)['sessionToken']
    e=requests.post(LG+'/api/ledger/sheet-entry',json={'orgId':org or 'x','entry':{'date':'2026-12-25','libelle':'Essai','montant_debit':5,'compte':'606100'},'date':'2026-12-25','libelle':'Essai','montant_debit':5,'compte':'606100','sessionToken':J},headers=H,timeout=30)
    l=requests.post(LG+'/api/ledger/query',json={'orgId':org,'command':'print','sessionToken':J},headers=H,timeout=30)
    dit('Ledger : écrire et lire répondent « choisis où ranger », pas une panne',[(x.status_code,x.json().get('errorCode')) for x in (e,l)]==[(409,'storage_required')]*2,(e.text,l.text))
    dit('rien chez nous : ni journal, ni dossier, ni adresse',chez_nous(org)==[],chez_nous(org))
print('\nNOM DÉJÀ PRIS, CODE DE SÉCURITÉ, SERVICE EN PANNE')
n=navigateur('pris',langue='fr',email='karim@example.org',nom='Ferme des  TILLEULS',autre='Ferme de Karim'); dit('nom pris : la page le dit, il en choisit un autre et ça marche',n.get('ok') is True,n)
J=sub('/api/auth/session-for-verified-email',email='zoe@example.org',emailVerified=True)['sessionToken']; ins=sub('/api/auth/session/2fa/enroll/start',token=J); secret=ins.get('secret') or ''
c=sub('/api/auth/session/2fa/enroll/confirm',token=J,code=totp.code_at(secret,time.time())) if secret else ins
n=navigateur('code',langue='fr',email='zoe@example.org',nom='Atelier Zoé',code=totp.code_at(secret,time.time()+30) if secret else ''); dit('avec un code de sécurité : code demandé, puis retour sur la page et création',n.get('ok') is True,(c,n))
P[2].terminate(); P[2].wait(10)
n=navigateur('panne',langue='fr',email='x@example.org'); dit('comptes en panne : message clair, rien ne se perd',n.get('ok') is True,n)
print('\n'+('SIMULÉ : TOUT EST VRAI' if not rate else f'{len(rate)} POINT(S) FAUX')); FAUX=1 if rate else 0
