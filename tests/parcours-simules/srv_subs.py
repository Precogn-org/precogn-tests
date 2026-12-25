import sys,os; sys.path.insert(0,os.environ['R']); import garde
W=os.environ['W']; os.chdir(W); sys.path.insert(0,W)
import db; db.DB_PATH=os.environ['T']+'/s.db'; db.ORGS_MIRROR_DIR=os.environ['T']+'/mir'
import app
db.init_db()
import json, login_mail
class FauxSMTP:   # le courriel est composé par le vrai code ; seul l'envoi est faux : il est déposé dans T/courriels.jsonl
    def __init__(self,*a,**k): pass
    def __enter__(self): return self
    def __exit__(self,*a): return False
    def starttls(self): pass
    def login(self,*a): pass
    def sendmail(self,de,a,texte):
        import email; from email.header import decode_header, make_header
        m=email.message_from_string(texte); corps=m.get_payload(0).get_payload(decode=True).decode()
        open(os.environ['T']+'/courriels.jsonl','a').write(json.dumps({'a':a[0],'sujet':str(make_header(decode_header(m['Subject']))),'corps':corps})+'\n')
login_mail.smtplib.SMTP=FauxSMTP
app.app.run(host='127.0.0.1',port=18882)
