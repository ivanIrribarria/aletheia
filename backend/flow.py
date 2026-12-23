"""One isolated synthetic booking. Only loopback services on the CI runner."""
import json
import smtplib
import subprocess
import time
from email.message import EmailMessage
from pathlib import Path
from urllib.request import Request, urlopen
from uuid import UUID, uuid4

import pika


def http(port, path, body=None, timeout=5, **headers):
    data = None if body is None else json.dumps(body).encode()
    request = Request(f'http://127.0.0.1:{port}{path}', data,
                      {'Content-Type': 'application/json', **headers})
    with urlopen(request, timeout=timeout) as response:
        return response.status, json.loads(response.read() or 'null')


def sql(query):
    return subprocess.check_output(['docker', 'exec', 'db', 'psql', '-U', 'athene',
                                    '-Atq', '-v', 'ON_ERROR_STOP=1', '-c', query], text=True).strip()


def eventually(fn):
    for attempt in range(45):
        try:
            return fn()
        except Exception:
            if attempt == 44:
                raise
            time.sleep(1)


def connect():
    return pika.BlockingConnection(pika.ConnectionParameters(
        '127.0.0.1', credentials=pika.PlainCredentials('runner', 'temporary')))


def payment(ref):
    eventually(lambda: http(8089, '/__admin/mappings'))
    match = {'method': 'POST', 'url': '/charges', 'headers': {'Idempotency-Key': {'equalTo': ref}}}
    for state, delay, status in [('Started', 1500, 201), ('Captured', 0, 200)]:
        mapping = {'scenarioName': 'charge', 'requiredScenarioState': state, 'request': match,
                   'response': {'status': status, 'fixedDelayMilliseconds': delay,
                                'jsonBody': {'receipt': ref, 'state': 'Captured'}}}
        if delay:
            mapping['newScenarioState'] = 'Captured'
        http(8089, '/__admin/mappings', mapping)
    headers = {'Idempotency-Key': ref}
    try:
        http(8089, '/charges', {}, 0.4, **headers)
        raise AssertionError('Expected timeout')
    except TimeoutError:
        pass
    states = http(8089, '/__admin/scenarios')[1]['scenarios']
    assert len(states) == 1 and states[0]['state'] == 'Captured'
    status, receipt = http(8089, '/charges', {}, **headers)
    assert status == 200 and receipt == {'receipt': ref, 'state': 'Captured'}
    time.sleep(1.6)
    count = http(8089, '/__admin/requests/count', match)[1]['count']
    assert count == 2
    return count


def deliver(ref):
    sql('CREATE TABLE inbox (booking UUID PRIMARY KEY)')
    with eventually(connect) as conn:
        channel = conn.channel()
        channel.queue_declare('confirmed', durable=True)
        channel.confirm_delivery()
        channel.basic_publish('', 'confirmed', ref.encode(), mandatory=True)
    sent = 0
    for retry in (False, True):
        with connect() as conn:
            channel = conn.channel()
            method, _, body = channel.basic_get('confirmed', auto_ack=False)
            assert body == ref.encode() and method.redelivered == retry
            fresh = sql(f"INSERT INTO inbox VALUES ('{ref}') ON CONFLICT DO NOTHING RETURNING booking")
            if fresh:
                message = EmailMessage()
                message['Subject'] = ref
                message['From'] = 'booking@aletheia.invalid'
                message['To'] = 'test@aletheia.invalid'
                message.set_content('Booking confirmed')
                with smtplib.SMTP('127.0.0.1', 1025, timeout=5) as smtp:
                    smtp.send_message(message)
                sent += 1
            if retry:
                channel.basic_ack(method.delivery_tag)
            # First connection closes without ACK. RabbitMQ must requeue.
    def mailbox():
        box = http(8025, '/api/v1/messages')[1]
        assert box['total'] == sent == 1 and box['messages'][0]['Subject'] == ref
        return box['total']
    return eventually(mailbox)


sql('INSERT INTO events VALUES (2,1),(3,1)')
key = {'Idempotency-Key': str(uuid4())}
first, booking = http(8080, '/events/2/bookings', {}, **key)
second, replay = http(8080, '/events/2/bookings', {}, **key)
assert (first, second) == (201, 200) and booking == replay and booking['eventId'] == 2
ref = str(UUID(booking['bookingId']))
event = sql('SELECT booking_id FROM booking_outbox JOIN bookings ON bookings.id=booking_id WHERE event_id=2')
assert event == ref
attempts = payment(ref)
messages = deliver(event)
Path('/tmp/flow.json').write_text(json.dumps(dict(booking=ref, attempts=attempts, messages=messages)))
