"""The practice server for the last parts of the walk. It answers like /api/kickoffs, over https on this Mac only:
the first time one game is about to kick off and another is hours away, the second time that other game has moved.
/kickoffs-es does the same with one game, in Spanish."""
import datetime
import http.server
import json
import ssl
import sys

reads = {}


def at(seconds):
    moment = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(seconds=seconds)
    return moment.strftime('%Y-%m-%dT%H:%M:%S.000Z')


def game(note, home_and_away, seconds, body):
    return {'id': f'practice-{note}', 'note': note, 'at': at(seconds), 'title': f'{home_and_away} in 15 minutes', 'body': body, 'matchup': home_and_away, 'off': False}


class Kickoffs(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        reads[self.path] = reads.get(self.path, 0) + 1
        first = reads[self.path] == 1
        if self.path.endswith('-es'):
            games = [game(900003, 'Chivas vs América', 7200 if first else 19800, 'Liga MX. En TUDN.')]
            moved = {'title': 'Cambio de hora', 'body': '{matchup}: nueva hora, {now} (antes {was}).', 'locale': 'es-MX'}
        else:
            games = [game(900002, 'Real Madrid v Barcelona', 7200 if first else 19800, 'On ESPN+, in your apps.')]
            moved = {'title': 'Kickoff moved', 'body': '{matchup} is now {now}. It was {was}.', 'locale': 'en-US'}
            if first:
                games.insert(0, game(900001, 'Arsenal v Chelsea', 40, 'On Peacock, in your apps.'))
        body = json.dumps({'games': games, 'moved': moved}).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)


where = sys.argv[1]
server = http.server.HTTPServer(('127.0.0.1', 8443), Kickoffs)
secure = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
secure.load_cert_chain(f'{where}/localhost.pem', f'{where}/localhost.key')
server.socket = secure.wrap_socket(server.socket, server_side=True)
server.serve_forever()
