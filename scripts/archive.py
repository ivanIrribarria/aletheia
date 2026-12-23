"""Only publish the synthetic HTTP fields used by Booking assertions."""
import base64
import gzip
import json
import os
import re
from pathlib import Path


def exchange(row):
    event, key, status, ms, payload, mime = row
    assert event in (0, 1, 99) and type(status) is int and type(ms) in (int, float)
    assert key in (None, 'invalid') or re.fullmatch('[a-f0-9-]{36}', key)
    body = {}
    if isinstance(payload, dict):
        if re.fullmatch('[a-f0-9-]{36}', str(payload.get('bookingId'))):
            body['bookingId'] = payload['bookingId']
        if type(payload.get('eventId')) is int:
            body['eventId'] = payload['eventId']
        if payload.get('code') in ('INVALID_KEY', 'SOLD_OUT', 'EVENT_NOT_FOUND'):
            body['code'] = payload['code']
    return [event, key, status, ms, body, str(mime).lower().split(';')[0] == 'application/json']


cases = {}
for path in sorted(Path('backend/target/http').glob('*.json')):
    if re.fullmatch('(lastSeat|simultaneousRetry|rejectsBadRequests|missingBookingIdBreaksContract)-[1-5]', path.stem):
        cases[path.stem] = [exchange(row) for row in json.loads(path.read_text())]
pairs = {}
perf = Path('/tmp/perf')
if perf.exists():
    for line in perf.read_text().splitlines():
        if line.startswith('pair='):
            number, first, retry = json.loads(line[5:])
            assert type(number) is int and 0 <= number < 100
            pairs[number] = [exchange(first), exchange(retry)]
data = dict(id=int(os.environ['GITHUB_RUN_ID']), attempt=int(os.environ['GITHUB_RUN_ATTEMPT']),
            sha=os.environ['GITHUB_SHA'], cases=cases, pairs=pairs,
            spec=json.loads(Path('backend/src/main/resources/static/openapi.json').read_text()))
flow = Path('/tmp/flow.json')
if flow.exists():
    result = json.loads(flow.read_text())
    assert re.fullmatch('[a-f0-9-]{36}', result['booking']) and result['attempts'] == 2 and result['messages'] == 1
    data['flow'] = dict(booking=result['booking'], attempts=2, messages=1)
steady = Path('/tmp/steady')
if steady.exists():
    windows = [[] for _ in range(6)]
    for line in steady.read_text().splitlines():
        if line.startswith('steady='):
            index, ms, error = json.loads(line[7:])
            assert type(index) is int and 0 <= index < 6 and 0 <= ms <= 60000 and error in (0, 1)
            windows[index].append([round(ms, 3), error])
    data['steady'] = windows
raw = json.dumps(data, separators=(',', ':'), allow_nan=False).encode()
with open(os.environ['GITHUB_OUTPUT'], 'a') as output:
    print('archive=' + base64.b64encode(gzip.compress(raw)).decode(), file=output)
print(f'{len(cases)} JUnit cases, {len(pairs)} k6 pairs')
