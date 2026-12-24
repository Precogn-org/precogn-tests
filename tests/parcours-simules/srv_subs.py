import sys,os
W=os.environ['W']; os.chdir(W); sys.path.insert(0,W)
import db; db.DB_PATH=os.environ['T']+'/s.db'; db.ORGS_MIRROR_DIR=os.environ['T']+'/mir'
import app
db.init_db()
app.app.run(host='127.0.0.1',port=18882)
