import sys,os; sys.path.insert(0,os.environ['R']); import garde
W=os.environ['W']; os.chdir(W); sys.path.insert(0,W)
import app
app.app.run(host='127.0.0.1',port=18880)
