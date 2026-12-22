const bookingReport = {
  "id": 51140586386,
  "attempt": 1,
  "sha": "57ffdec56d9a40ba44c6261a48eb8860a345353d",
  "date": "2026-12-22T18:49:49Z",
  "status": "success",
  "groups": {
    "lastSeat": [
      5,
      0,
      0
    ],
    "rejectsBadRequests": [
      1,
      0,
      0
    ],
    "missingBookingIdBreaksContract": [
      1,
      0,
      0
    ],
    "simultaneousRetry": [
      5,
      0,
      0
    ]
  },
  "k6": {
    "times": [
      4.5,
      8.31,
      9.55,
      132.16
    ],
    "requests": 200,
    "errors": 0,
    "failed": 0
  },
  "samples": [
    "HTTP lastSeat · [\"15dca537-0073-4ff9-b3da-3aed6bd34b54\",\"aa3d6f54-7d8e-4006-8e5d-34747d974864\",\"cdf5ed65-c4cc-4239-a89d-d5b9cf788649\",200,198,409,101,201,101,200,14]",
    "HTTP simultaneousRetry · [\"fc7b578b-348f-4915-9867-bd29d76b6295\",\"fc7b578b-348f-4915-9867-bd29d76b6295\",\"36b7f5ed-08ef-4899-a871-b0424b8a7cc5\",200,3,200,11,201,10,200,8]",
    "HTTP rejectsBadRequests · [\"ce85e400-3d77-4593-854b-6ef6a45d68d0\",\"\",\"\",200,5,400,9,400,6,404,7]"
  ],
  "exchanges": {
    "lastSeat-1": [
      [
        0,
        null,
        200,
        198,
        {},
        true
      ],
      [
        1,
        "15dca537-0073-4ff9-b3da-3aed6bd34b54",
        409,
        101,
        {
          "code": "SOLD_OUT"
        },
        true
      ],
      [
        1,
        "aa3d6f54-7d8e-4006-8e5d-34747d974864",
        201,
        101,
        {
          "bookingId": "cdf5ed65-c4cc-4239-a89d-d5b9cf788649",
          "eventId": 1
        },
        true
      ],
      [
        1,
        "aa3d6f54-7d8e-4006-8e5d-34747d974864",
        200,
        14,
        {
          "bookingId": "cdf5ed65-c4cc-4239-a89d-d5b9cf788649",
          "eventId": 1
        },
        true
      ]
    ],
    "rejectsBadRequests-1": [
      [
        0,
        null,
        200,
        5,
        {},
        true
      ],
      [
        1,
        null,
        400,
        9,
        {
          "code": "INVALID_KEY"
        },
        true
      ],
      [
        1,
        "invalid",
        400,
        6,
        {
          "code": "INVALID_KEY"
        },
        true
      ],
      [
        99,
        "ce85e400-3d77-4593-854b-6ef6a45d68d0",
        404,
        7,
        {
          "code": "EVENT_NOT_FOUND"
        },
        true
      ]
    ],
    "simultaneousRetry-1": [
      [
        0,
        null,
        200,
        3,
        {},
        true
      ],
      [
        1,
        "fc7b578b-348f-4915-9867-bd29d76b6295",
        201,
        10,
        {
          "bookingId": "36b7f5ed-08ef-4899-a871-b0424b8a7cc5",
          "eventId": 1
        },
        true
      ],
      [
        1,
        "fc7b578b-348f-4915-9867-bd29d76b6295",
        200,
        11,
        {
          "bookingId": "36b7f5ed-08ef-4899-a871-b0424b8a7cc5",
          "eventId": 1
        },
        true
      ],
      [
        1,
        "fc7b578b-348f-4915-9867-bd29d76b6295",
        200,
        8,
        {
          "bookingId": "36b7f5ed-08ef-4899-a871-b0424b8a7cc5",
          "eventId": 1
        },
        true
      ]
    ]
  }
}
const bookingHistory = [{"id":51140586386,"run_attempt":1,"run_number":6,"head_sha":"57ffdec56d9a40ba44c6261a48eb8860a345353d","status":"completed","conclusion":"success","run_started_at":"2026-12-22T18:48:30Z","updated_at":"2026-12-22T18:49:49Z","jobs":[{"name":"booking","status":"completed","conclusion":"success","started_at":"2026-12-22T18:48:37Z","completed_at":"2026-12-22T18:49:28Z","steps":[{"name":"Set up job","status":"completed","conclusion":"success","started_at":"2026-12-22T18:48:38Z","completed_at":"2026-12-22T18:48:39Z"},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T18:48:39Z","completed_at":"2026-12-22T18:48:40Z"},{"name":"Run actions/setup-java@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T18:48:40Z","completed_at":"2026-12-22T18:48:40Z"},{"name":"Run sh mvnw -B -ntp verify","status":"completed","conclusion":"success","started_at":"2026-12-22T18:48:40Z","completed_at":"2026-12-22T18:49:07Z"},{"name":"Run python3 scripts/report.py","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:07Z","completed_at":"2026-12-22T18:49:07Z"},{"name":"Run bounded k6 checks on an isolated local database","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:07Z","completed_at":"2026-12-22T18:49:26Z"},{"name":"Prepare public request report","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:26Z","completed_at":"2026-12-22T18:49:26Z"},{"name":"Post Run actions/setup-java@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:26Z","completed_at":"2026-12-22T18:49:26Z"},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:26Z","completed_at":"2026-12-22T18:49:27Z"},{"name":"Complete job","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:27Z","completed_at":"2026-12-22T18:49:27Z"}]},{"name":"JUnit · {\"lastSeat\":[5,0,0],\"rejectsBadRequests\":[1,0,0],\"missingBookingIdBreaksContract\":[1,0,0],\"simultaneousRetry\":[5,0,0]} · k6 · {\"times\":[4.5,8.31,9.55,132.16],\"requests\":200,\"errors\":0,\"failed\":0}","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:43Z","completed_at":"2026-12-22T18:49:48Z","steps":[{"name":"Set up job","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:44Z","completed_at":"2026-12-22T18:49:44Z"},{"name":"HTTP lastSeat · [\"15dca537-0073-4ff9-b3da-3aed6bd34b54\",\"aa3d6f54-7d8e-4006-8e5d-34747d974864\",\"cdf5ed65-c4cc-4239-a89d-d5b9cf788649\",200,198,409,101,201,101,200,14]","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:44Z","completed_at":"2026-12-22T18:49:45Z"},{"name":"HTTP simultaneousRetry · [\"fc7b578b-348f-4915-9867-bd29d76b6295\",\"fc7b578b-348f-4915-9867-bd29d76b6295\",\"36b7f5ed-08ef-4899-a871-b0424b8a7cc5\",200,3,200,11,201,10,200,8]","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:45Z","completed_at":"2026-12-22T18:49:45Z"},{"name":"HTTP rejectsBadRequests · [\"ce85e400-3d77-4593-854b-6ef6a45d68d0\",\"\",\"\",200,5,400,9,400,6,404,7]","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:45Z","completed_at":"2026-12-22T18:49:45Z"},{"name":"Complete job","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:45Z","completed_at":"2026-12-22T18:49:45Z"}]},{"name":"publish","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:36Z","completed_at":"2026-12-22T18:49:39Z","steps":[{"name":"Set up job","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:36Z","completed_at":"2026-12-22T18:49:37Z"},{"name":"Save synthetic request report","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:37Z","completed_at":"2026-12-22T18:49:38Z"},{"name":"Complete job","status":"completed","conclusion":"success","started_at":"2026-12-22T18:49:38Z","completed_at":"2026-12-22T18:49:38Z"}]}]},{"id":51137918046,"run_attempt":1,"run_number":5,"head_sha":"a57926728e8636d9ca8438615633efa82a7408be","status":"completed","conclusion":"success","run_started_at":"2026-12-22T18:35:52Z","updated_at":"2026-12-22T18:37:05Z","jobs":[{"name":"booking","status":"completed","conclusion":"success","started_at":"2026-12-22T18:36:00Z","completed_at":"2026-12-22T18:36:52Z","steps":[{"name":"Set up job","status":"completed","conclusion":"success","started_at":"2026-12-22T18:36:01Z","completed_at":"2026-12-22T18:36:02Z"},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T18:36:02Z","completed_at":"2026-12-22T18:36:04Z"},{"name":"Run actions/setup-java@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T18:36:04Z","completed_at":"2026-12-22T18:36:04Z"},{"name":"Run sh mvnw -B -ntp verify","status":"completed","conclusion":"success","started_at":"2026-12-22T18:36:04Z","completed_at":"2026-12-22T18:36:30Z"},{"name":"Run python3 scripts/report.py","status":"completed","conclusion":"success","started_at":"2026-12-22T18:36:30Z","completed_at":"2026-12-22T18:36:30Z"},{"name":"Run bounded k6 checks on an isolated local database","status":"completed","conclusion":"success","started_at":"2026-12-22T18:36:30Z","completed_at":"2026-12-22T18:36:49Z"},{"name":"Post Run actions/setup-java@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T18:36:49Z","completed_at":"2026-12-22T18:36:50Z"},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T18:36:50Z","completed_at":"2026-12-22T18:36:50Z"},{"name":"Complete job","status":"completed","conclusion":"success","started_at":"2026-12-22T18:36:50Z","completed_at":"2026-12-22T18:36:50Z"}]},{"name":"JUnit · {\"lastSeat\":[5,0,0],\"rejectsBadRequests\":[1,0,0],\"missingBookingIdBreaksContract\":[1,0,0],\"simultaneousRetry\":[5,0,0]} · k6 · {\"times\":[3.81,15.59,23.46,107.58],\"requests\":200,\"errors\":0,\"failed\":0}","status":"completed","conclusion":"success","started_at":"2026-12-22T18:37:00Z","completed_at":"2026-12-22T18:37:04Z","steps":[{"name":"Set up job","status":"completed","conclusion":"success","started_at":"2026-12-22T18:37:01Z","completed_at":"2026-12-22T18:37:01Z"},{"name":"HTTP lastSeat · [\"233293d4-2f4f-44a4-a11d-e88316e15a07\",\"38555ff0-23d9-4449-883b-1e6bd8cb5af7\",\"684de8e5-0964-4f53-86e0-695b6fa24847\",200,211,201,107,409,106,200,14]","status":"completed","conclusion":"success","started_at":"2026-12-22T18:37:01Z","completed_at":"2026-12-22T18:37:01Z"},{"name":"HTTP simultaneousRetry · [\"1509666e-31e1-4fd8-b255-2cf85892cdfd\",\"1509666e-31e1-4fd8-b255-2cf85892cdfd\",\"28a9fd12-db33-4529-8596-f028333969d1\",200,6,200,15,201,13,200,12]","status":"completed","conclusion":"success","started_at":"2026-12-22T18:37:01Z","completed_at":"2026-12-22T18:37:01Z"},{"name":"HTTP rejectsBadRequests · [\"820475a3-b995-41f0-94fc-06bed58b1d48\",\"\",\"\",200,6,400,10,400,8,404,8]","status":"completed","conclusion":"success","started_at":"2026-12-22T18:37:01Z","completed_at":"2026-12-22T18:37:01Z"},{"name":"Complete job","status":"completed","conclusion":"success","started_at":"2026-12-22T18:37:01Z","completed_at":"2026-12-22T18:37:01Z"}]}]},{"id":51090179722,"run_attempt":1,"run_number":4,"head_sha":"7f467ba9a3ed835ce173646a4252654356c17e7a","status":"completed","conclusion":"success","run_started_at":"2026-12-22T15:03:05Z","updated_at":"2026-12-22T15:04:06Z","jobs":[{"name":"booking","status":"completed","conclusion":"success","started_at":"2026-12-22T15:03:13Z","completed_at":"2026-12-22T15:03:56Z","steps":[{"name":"Set up job","status":"completed","conclusion":"success","started_at":"2026-12-22T15:03:14Z","completed_at":"2026-12-22T15:03:15Z"},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T15:03:15Z","completed_at":"2026-12-22T15:03:15Z"},{"name":"Run actions/setup-java@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T15:03:15Z","completed_at":"2026-12-22T15:03:15Z"},{"name":"Run sh mvnw -B -ntp verify","status":"completed","conclusion":"success","started_at":"2026-12-22T15:03:15Z","completed_at":"2026-12-22T15:03:35Z"},{"name":"Run python3 scripts/report.py","status":"completed","conclusion":"success","started_at":"2026-12-22T15:03:35Z","completed_at":"2026-12-22T15:03:35Z"},{"name":"Run bounded k6 checks on an isolated local database","status":"completed","conclusion":"success","started_at":"2026-12-22T15:03:35Z","completed_at":"2026-12-22T15:03:54Z"},{"name":"Post Run actions/setup-java@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T15:03:54Z","completed_at":"2026-12-22T15:03:54Z"},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T15:03:54Z","completed_at":"2026-12-22T15:03:54Z"},{"name":"Complete job","status":"completed","conclusion":"success","started_at":"2026-12-22T15:03:54Z","completed_at":"2026-12-22T15:03:54Z"}]},{"name":"JUnit · {\"lastSeat\":[5,0,0],\"rejectsBadRequests\":[1,0,0],\"missingBookingIdBreaksContract\":[1,0,0],\"simultaneousRetry\":[5,0,0]} · k6 · {\"times\":[2.22,5.48,8.9,79.37],\"requests\":200,\"errors\":0,\"failed\":0}","status":"completed","conclusion":"success","started_at":"2026-12-22T15:04:03Z","completed_at":"2026-12-22T15:04:06Z","steps":[{"name":"Set up job","status":"completed","conclusion":"success","started_at":"2026-12-22T15:04:04Z","completed_at":"2026-12-22T15:04:04Z"},{"name":"Run echo \"Counts per case are passed, failed, skipped.\"","status":"completed","conclusion":"success","started_at":"2026-12-22T15:04:04Z","completed_at":"2026-12-22T15:04:04Z"},{"name":"Complete job","status":"completed","conclusion":"success","started_at":"2026-12-22T15:04:04Z","completed_at":"2026-12-22T15:04:04Z"}]}]},{"id":51087548997,"run_attempt":1,"run_number":3,"head_sha":"d7c7287e2df1b97d081b44bf3930746bc7bb528d","status":"completed","conclusion":"success","run_started_at":"2026-12-22T14:51:20Z","updated_at":"2026-12-22T14:52:30Z","jobs":[{"name":"booking","status":"completed","conclusion":"success","started_at":"2026-12-22T14:51:29Z","completed_at":"2026-12-22T14:52:19Z","steps":[{"name":"Set up job","status":"completed","conclusion":"success","started_at":"2026-12-22T14:51:30Z","completed_at":"2026-12-22T14:51:31Z"},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T14:51:31Z","completed_at":"2026-12-22T14:51:32Z"},{"name":"Run actions/setup-java@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T14:51:32Z","completed_at":"2026-12-22T14:51:32Z"},{"name":"Run sh mvnw -B -ntp verify","status":"completed","conclusion":"success","started_at":"2026-12-22T14:51:32Z","completed_at":"2026-12-22T14:52:02Z"},{"name":"Run python3 scripts/report.py","status":"completed","conclusion":"success","started_at":"2026-12-22T14:52:02Z","completed_at":"2026-12-22T14:52:02Z"},{"name":"Run bounded k6 checks on an isolated local database","status":"completed","conclusion":"success","started_at":"2026-12-22T14:52:02Z","completed_at":"2026-12-22T14:52:16Z"},{"name":"Post Run actions/setup-java@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T14:52:16Z","completed_at":"2026-12-22T14:52:16Z"},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T14:52:16Z","completed_at":"2026-12-22T14:52:17Z"},{"name":"Complete job","status":"completed","conclusion":"success","started_at":"2026-12-22T14:52:17Z","completed_at":"2026-12-22T14:52:17Z"}]},{"name":"JUnit · {\"lastSeat\":[5,0,0],\"rejectsBadRequests\":[1,0,0],\"missingBookingIdBreaksContract\":[1,0,0],\"simultaneousRetry\":[5,0,0]} · k6 · {\"times\":[4.56,8.6,10.33,129.16],\"requests\":200,\"errors\":0,\"failed\":0}","status":"completed","conclusion":"success","started_at":"2026-12-22T14:52:27Z","completed_at":"2026-12-22T14:52:30Z","steps":[{"name":"Set up job","status":"completed","conclusion":"success","started_at":"2026-12-22T14:52:28Z","completed_at":"2026-12-22T14:52:28Z"},{"name":"Run echo \"Counts per case are passed, failed, skipped.\"","status":"completed","conclusion":"success","started_at":"2026-12-22T14:52:28Z","completed_at":"2026-12-22T14:52:28Z"},{"name":"Complete job","status":"completed","conclusion":"success","started_at":"2026-12-22T14:52:28Z","completed_at":"2026-12-22T14:52:28Z"}]}]},{"id":51085249332,"run_attempt":1,"run_number":2,"head_sha":"6808fd2011bcd2439818855906b35b04ed21fe5b","status":"completed","conclusion":"success","run_started_at":"2026-12-22T14:41:06Z","updated_at":"2026-12-22T14:41:58Z","jobs":[{"name":"booking","status":"completed","conclusion":"success","started_at":"2026-12-22T14:41:16Z","completed_at":"2026-12-22T14:41:47Z","steps":[{"name":"Set up job","status":"completed","conclusion":"success","started_at":"2026-12-22T14:41:16Z","completed_at":"2026-12-22T14:41:17Z"},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T14:41:17Z","completed_at":"2026-12-22T14:41:18Z"},{"name":"Run actions/setup-java@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T14:41:18Z","completed_at":"2026-12-22T14:41:18Z"},{"name":"Run sh mvnw -B -ntp verify","status":"completed","conclusion":"success","started_at":"2026-12-22T14:41:18Z","completed_at":"2026-12-22T14:41:44Z"},{"name":"Run python3 scripts/report.py","status":"completed","conclusion":"success","started_at":"2026-12-22T14:41:44Z","completed_at":"2026-12-22T14:41:44Z"},{"name":"Post Run actions/setup-java@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T14:41:44Z","completed_at":"2026-12-22T14:41:44Z"},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T14:41:44Z","completed_at":"2026-12-22T14:41:44Z"},{"name":"Complete job","status":"completed","conclusion":"success","started_at":"2026-12-22T14:41:44Z","completed_at":"2026-12-22T14:41:44Z"}]},{"name":"JUnit · {\"lastSeat\":[5,0,0],\"rejectsBadRequests\":[1,0,0],\"missingBookingIdBreaksContract\":[1,0,0],\"simultaneousRetry\":[5,0,0]}","status":"completed","conclusion":"success","started_at":"2026-12-22T14:41:54Z","completed_at":"2026-12-22T14:41:57Z","steps":[{"name":"Set up job","status":"completed","conclusion":"success","started_at":"2026-12-22T14:41:55Z","completed_at":"2026-12-22T14:41:55Z"},{"name":"Run echo \"Counts per case are passed, failed, skipped.\"","status":"completed","conclusion":"success","started_at":"2026-12-22T14:41:55Z","completed_at":"2026-12-22T14:41:55Z"},{"name":"Complete job","status":"completed","conclusion":"success","started_at":"2026-12-22T14:41:55Z","completed_at":"2026-12-22T14:41:55Z"}]}]},{"id":51082947742,"run_attempt":1,"run_number":1,"head_sha":"e5dd0063eb400efbd3a21a701919bee695e27b40","status":"completed","conclusion":"success","run_started_at":"2026-12-22T14:30:49Z","updated_at":"2026-12-22T14:31:29Z","jobs":[{"name":"booking","status":"completed","conclusion":"success","started_at":"2026-12-22T14:30:58Z","completed_at":"2026-12-22T14:31:28Z","steps":[{"name":"Set up job","status":"completed","conclusion":"success","started_at":"2026-12-22T14:30:59Z","completed_at":"2026-12-22T14:31:00Z"},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T14:31:00Z","completed_at":"2026-12-22T14:31:01Z"},{"name":"Run actions/setup-java@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T14:31:01Z","completed_at":"2026-12-22T14:31:01Z"},{"name":"Run sh mvnw -B -ntp verify","status":"completed","conclusion":"success","started_at":"2026-12-22T14:31:01Z","completed_at":"2026-12-22T14:31:25Z"},{"name":"Post Run actions/setup-java@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T14:31:25Z","completed_at":"2026-12-22T14:31:26Z"},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","started_at":"2026-12-22T14:31:26Z","completed_at":"2026-12-22T14:31:26Z"},{"name":"Complete job","status":"completed","conclusion":"success","started_at":"2026-12-22T14:31:26Z","completed_at":"2026-12-22T14:31:26Z"}]}]}]
