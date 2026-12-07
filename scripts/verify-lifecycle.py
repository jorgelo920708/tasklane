#!/usr/bin/env python3
"""Verify persistence across restart and normal down/up; keeps all application records."""
import json
import subprocess
import urllib.request
import uuid

base_url = 'http://localhost:8080'
access_token = None

def request(path, body=None):
    data = None if body is None else json.dumps(body).encode()
    headers = {'Content-Type': 'application/json', 'X-TaskLane-Request': '1'}
    if access_token:
        headers['Authorization'] = f'Bearer {access_token}'
    with urllib.request.urlopen(urllib.request.Request(base_url + path, data=data, headers=headers), timeout=30) as response:
        return json.load(response)

def compose(*arguments):
    subprocess.run(['docker', 'compose', *arguments], check=True)

def seed_counts():
    return subprocess.check_output(['docker', 'compose', 'exec', '-T', 'postgres', 'psql', '-U', 'tasklane', '-d', 'tasklane', '-Atc', "SELECT count(DISTINCT users.id),count(tasks.id) FROM users LEFT JOIN tasks ON tasks.owner_id=users.id WHERE email IN ('alex@tasklane.local','sam@tasklane.local')"], text=True).strip()

email = f'lifecycle-{uuid.uuid4()}@example.test'
access_token = request('/api/accounts/register', {'name': 'Lifecycle Test', 'email': email, 'password': 'LifecyclePassword123!'})['accessToken']
item = request('/api/tasks', {'title': 'Survives normal restart', 'description': 'Verification record', 'due_date': '2024-02-29'})
counts = seed_counts()
assert counts == '2|6', counts
for arguments in [('restart',), ('down',)]:
    compose(*arguments)
    compose('up', '-d', '--wait')
    restored = request('/api/tasks/' + item['id'])
    assert restored == item, (restored, item)
    assert request('/api/accounts/me')['email'] == email
    assert seed_counts() == counts
print('PASS: task, calendar date, JWT authentication, and demo counts survived restart and normal down/up.')
