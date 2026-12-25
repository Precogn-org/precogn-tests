# Exécuté par parcours.py. Personnes et organisations FICTIVES.
M={n:n+'@example.org' for n in('lea','karim','zoe')}; rate=[]
def dit(nom,ok,x=''):
    print(('  ✓ ' if ok else '  ✗ ')+nom+('' if ok else '   ← '+str(x)[:300]),flush=True); ok or rate.append(nom)
def lib(qui,fn,*a):
    r=subprocess.run(['node',R+'/client.cjs',BIB,M[qui],fn,json.dumps(a)],capture_output=True,text=True,env={**os.environ,'CLE_ESSAI':K},timeout=120)
    try: return json.loads(r.stdout)
    except Exception: return {'exception':(r.stdout+r.stderr)[-300:]}
def sub(route,**j): r=requests.post(S+route,json=j,headers=H,timeout=30); return r.json()
for n in M: globals()['uid_'+n]=sub('/api/account/upsert',email=M[n])['user']['uid']
for o in('structory','jdb','suivre_mes_comptes','comptacopro','green'): sub('/api/org/register',orgId=o,name=o,ownerUid=sub('/api/account/upsert',email='maison@example.org')['user']['uid'])
J_={n:sub('/api/auth/session-for-verified-email',email=M[n],emailVerified=True)['sessionToken'] for n in M}
def annuaire(): return requests.get(A+'/api/docling/orgs',headers=H,timeout=20).json()['orgs']
def drive(qui,**p): return requests.post(A+'/_drive',json={'qui':M[qui],**p},timeout=20).json()
def acces(qui,o):   # ce que la personne obtient VRAIMENT, sa session restant ouverte
    s={'sessionToken':J_[qui]}
    return {'chiffres':requests.get(A+f'/api/org/{o}/metrics',params={'module':'jdb',**s},headers=H,timeout=30).status_code,
            'journal':requests.post(LG+'/api/ledger/query',json={'orgId':o,'command':'print',**s},headers=H,timeout=30).status_code,
            'écrire':ecrire(qui,o,'Essai')[0],
            'dans sa liste':200 if o in [x['org_id'] for x in requests.get(S+'/api/account/orgs',params={'uid':globals()['uid_'+qui]},headers=H,timeout=20).json()['orgs']] else 403}
def ecrire(qui,o,libelle,compte='606100'):
    r=requests.post(LG+'/api/ledger/sheet-entry',json={'orgId':o,'entry':{'date':'2026-12-24','libelle':libelle,'montant_debit':12.5,'compte':compte},'date':'2026-12-24','libelle':libelle,'montant_debit':12.5,'compte':compte,'sessionToken':J_[qui]},headers=H,timeout=40); return r.status_code,r.text[:300]

def dossiers(qui,i=None):
    return [n for x in drive(qui,op='liste',id=i or 'MonDrive:'+M[qui]) if x['dossier'] for n in [x['name']]+dossiers(qui,x['id'])]
def orgs(qui): return [x['org_id'] for x in requests.get(S+'/api/account/orgs',params={'uid':globals()['uid_'+qui]},headers=H,timeout=20).json()['orgs']]
print('\nCRÉER UNE ORGANISATION')
c=lib('lea','identityCreateOrg','Ferme du Lac','Léa','','jdb'); F_=c.get('orgId','?')
dit('Léa la crée : dossier chez elle, adresse connue, elle est propriétaire',c.get('success') is True and annuaire().get(F_,{}).get('folderId')==c.get('folderId') and F_ in orgs('lea'),c)
for nom in ('Ferme du Lac','FERME  du lac'):
    avant=dossiers('karim'); k=lib('karim','identityCreateOrg',nom,'Karim','','jdb')
    dit(f'« {nom} » par Karim : « déjà pris »',k.get('errorCode')=='org_id_taken',k)
    dit('   rien de créé : ni dossier, ni organisation, ni adresse changée',(dossiers('karim'),orgs('karim'),annuaire()[F_]['folderId'])==(avant,[],c.get('folderId')),dossiers('karim'))
sub('/api/org/register',orgId='cabane_jdb_lyos',name='Cabane',ownerUid=uid_lea)
avant=dossiers('karim'); k=lib('karim','identityCreateOrg','Cabane','Karim','','jdb')
dit('nom connu du seul service des comptes : « déjà pris »',k.get('errorCode')=='org_id_taken',k); dit('   aucun dossier ne reste dans son Drive',dossiers('karim')==avant,dossiers('karim'))
print('\nRETIRER UN MEMBRE')
lib('lea','accountUpsertUser',M['karim'],'fr'); i=lib('lea','accountOrgInvitationCreate',F_,uid_karim,'viewer'); m=lib('karim','accountMyInvitations'); lib('karim','accountInvitationDecide',(m.get('invitations') or [{}])[0].get('id'),'accept')
x=acces('karim',F_); dit('Karim, invité, lit les chiffres et le journal',(x['chiffres'],x['journal'],x['dans sa liste'])==(200,200,200),x)
drive('lea',op='fichier',parent=c['folderId'],name='user_karim.json',data=json.dumps({'id':'USER-k','uid':'k','type':'User','owner':'org:'+F_,'contenu':{'email':M['karim'],'role':'owner'}}))   # sa fiche reste dans le Drive
r=lib('lea','accountOrgMemberRemove',F_,'inconnu'); dit("un retrait sans effet n'est pas annoncé comme réussi",r.get('success') is not True,r)
r=lib('lea','accountOrgMemberRemove',F_,uid_karim); dit('Léa le retire',r.get('success') is True,r)
x=acces('karim',F_); dit('il perd tout, tout de suite, sa session restant ouverte',all(v in(401,403) for v in x.values()),x)
requests.post(A+'/_index',timeout=60); x=acces('karim',F_); dit('... et encore après la relecture du Drive, où sa fiche reste',all(v in(401,403) for v in x.values()),x)
p=lib('lea','identityGetOrgProfile',F_); dit("il n'est plus dans la liste des membres affichée",M['karim'] not in [str(z.get('email')) for z in p.get('members') or []] and p.get('success'),p.get('members'))
r=lib('lea','accountOrgMemberRemove',F_,uid_lea); dit('la dernière propriétaire ne peut pas être retirée',r.get('success') is not True,r)
print('\n'+('SIMULÉ : TOUT EST VRAI' if not rate else f'{len(rate)} POINT(S) FAUX (simulé)')); FAUX=len(rate)
