"""The practice server for the last parts of the walk. It answers like /api/kickoffs, over https on this Mac only:
the first time one game is about to kick off and another is hours away, the second time that other game has moved.
/kickoffs-es does the same with one game, in Spanish. /kickoffs-early has two games tomorrow morning."""
import datetime
import http.server
import json
import ssl
import sys

reads = {}


def at(seconds):
    moment = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(seconds=seconds)
    return moment.strftime('%Y-%m-%dT%H:%M:%S.000Z')


def game(note, home_and_away, seconds, body, where='On Peacock'):
    return {'id': f'practice-{note}', 'note': note, 'at': at(seconds), 'title': f'{home_and_away} in 15 minutes', 'body': body, 'matchup': home_and_away, 'where': where, 'off': False}


def until_tomorrow(hour, minute):
    """Seconds from now until fifteen minutes before a kickoff tomorrow, on this Mac's clock."""
    now = datetime.datetime.now()
    kickoff = (now + datetime.timedelta(days=1)).replace(hour=hour, minute=minute, second=0, microsecond=0)
    return (kickoff - now).total_seconds() - 15 * 60


# As the live server words it (eveningWords in src/lib/alertText.ts).
EVENING = {'title': 'Early game tomorrow', 'titleMore': 'Early games tomorrow', 'one': '{time}: {matchup}. {where}.', 'more': 'Plus {n} more that morning.'}


class Kickoffs(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        reads[self.path] = reads.get(self.path, 0) + 1
        first = reads[self.path] == 1
        if self.path.endswith('-es'):
            games = [game(900003, 'Chivas vs América', 7200 if first else 19800, 'Liga MX. En TUDN.')]
            moved = {'title': 'Cambio de hora', 'body': '{matchup}: nueva hora, {now} (antes {was}).', 'locale': 'es-MX'}
        elif self.path.endswith('-early'):
            games = [game(900005, 'Manchester City v Everton', until_tomorrow(10, 0), 'On USA Network.', 'On USA Network'), game(900004, 'Arsenal v Chelsea', until_tomorrow(7, 30), 'On Peacock.')]
            moved = {'title': 'Kickoff moved', 'body': '{matchup} is now {now}. It was {was}.', 'locale': 'en-US'}
        else:
            games = [game(900002, 'Real Madrid v Barcelona', 7200 if first else 19800, 'On ESPN+, in your apps.')]
            moved = {'title': 'Kickoff moved', 'body': '{matchup} is now {now}. It was {was}.', 'locale': 'en-US'}
            if first:
                games.insert(0, game(900001, 'Arsenal v Chelsea', 40, 'On Peacock, in your apps.'))
        body = json.dumps({'games': games, 'moved': moved, 'evening': EVENING}).encode()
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
