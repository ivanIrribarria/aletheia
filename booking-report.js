const bookingReport = {
  "id": 51137918046,
  "attempt": 1,
  "sha": "a57926728e8636d9ca8438615633efa82a7408be",
  "date": "2026-12-22T18:37:05Z",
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
      3.81,
      15.59,
      23.46,
      107.58
    ],
    "requests": 200,
    "errors": 0,
    "failed": 0
  },
  "samples": [
    "HTTP lastSeat · [\"233293d4-2f4f-44a4-a11d-e88316e15a07\",\"38555ff0-23d9-4449-883b-1e6bd8cb5af7\",\"684de8e5-0964-4f53-86e0-695b6fa24847\",200,211,201,107,409,106,200,14]",
    "HTTP simultaneousRetry · [\"1509666e-31e1-4fd8-b255-2cf85892cdfd\",\"1509666e-31e1-4fd8-b255-2cf85892cdfd\",\"28a9fd12-db33-4529-8596-f028333969d1\",200,6,200,15,201,13,200,12]",
    "HTTP rejectsBadRequests · [\"820475a3-b995-41f0-94fc-06bed58b1d48\",\"\",\"\",200,6,400,10,400,8,404,8]"
  ]
}
