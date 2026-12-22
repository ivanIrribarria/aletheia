"""Export only aggregate JUnit data, never environment properties or test logs."""

import json
import re
import os
from pathlib import Path
import xml.etree.ElementTree as ET

groups = {}
for file in sorted(Path('backend/target/surefire-reports').glob('TEST-*.xml')):
    for case in ET.parse(file).iter('testcase'):
        name = case.get('name').split('(')[0]
        result = groups.setdefault(name, dict(passed=0, failed=0, skipped=0))
        if case.find('skipped') is not None:
            result['skipped'] += 1
        elif case.find('failure') is not None or case.find('error') is not None:
            result['failed'] += 1
        else:
            result['passed'] += 1

report = {key: list(value.values()) for key, value in groups.items()}
with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf-8') as output:
    print('report=' + json.dumps(report, separators=(',', ':')), file=output)
    for name in ('lastSeat', 'simultaneousRetry', 'rejectsBadRequests'):
        path = Path('backend/target') / (name + '.json')
        if not path.exists() or not report.get(name, [0])[0]:
            continue
        trace = json.loads(path.read_text())
        if (len(trace) == 11 and all(isinstance(v, str) and re.fullmatch(r'[a-f0-9-]{36}|', v) for v in trace[:3])
                and all(type(n) is int and n >= 0 for n in trace[3:])):
            print(name + '=' + json.dumps(trace, separators=(',', ':')), file=output)
