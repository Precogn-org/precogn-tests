"""Un parcours simulé ne touche JAMAIS les services en ligne : toute connexion à un port 8000-8099 de cette machine, ou à une autre machine, est refusée (le 25/12/2026, la passerelle d'Analyzor, dont l'adresse est en dur, y menait)."""
import socket
_vrai = socket.socket.connect
def _connect(self, adresse):
    if self.family in (socket.AF_INET, socket.AF_INET6):
        hote, port = str(adresse[0]), adresse[1]
        if hote not in ('127.0.0.1', '::1', 'localhost') or not 18800 <= port <= 18899:
            raise ConnectionRefusedError(f'parcours simulé : sortie interdite vers {hote}:{port}')
    return _vrai(self, adresse)
socket.socket.connect = _connect
