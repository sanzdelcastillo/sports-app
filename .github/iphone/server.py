"""The practice server for the last parts of the walk. It answers like /api/kickoffs, over https on this Mac only:
the first time one game is about to kick off and another is hours away, the second time that other game has moved.
/kickoffs-es does the same with one game, in Spanish. /kickoffs-early has two games tomorrow morning.
/goals stands in for /api/goals and for Apple: it writes down what a phone asks for, and soon after sends it a goal.
/heard tells the walk what has been asked so far."""
import datetime
import http.server
import json
import os
import ssl
import subprocess
import sys
import threading

reads = {}
heard = []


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


def send_goal():
    subprocess.run(['xcrun', 'simctl', 'push', os.environ['UDID'], 'com.pitchside.app', os.environ['GOALS'] + '/goal.json'], check=False)


class Kickoffs(http.server.BaseHTTPRequestHandler):
    def answer(self, what):
        body = json.dumps(what).encode()
        self.send_response(200)
        # The app's page has an address of its own, so its questions come from outside.
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'content-type')
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.answer({})

    def do_POST(self):
        wish = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        print('THE PHONE ASKED', json.dumps(wish), file=sys.stderr, flush=True)
        heard.append(wish)
        self.answer({'ok': True})
        if 'goals' in wish.get('kinds', []) and 'sent' not in reads:
            reads['sent'] = 1
            threading.Timer(15, send_goal).start()

    def do_GET(self):
        if self.path == '/goals':
            return self.answer({'on': True})
        if self.path == '/heard':
            return self.answer(heard)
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
