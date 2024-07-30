# Quiz / Accessibility API

Quiz is the accessibility challenge for Geocaptcha.

## Workflow

### Step 1 / init quiz challenge

**Request Example :**
```
curl -X 'GET' \
  'http://localhost:3000/api/v1/challenge?type=quiz' \
  -H 'accept: application/json'
```

**Response :**
- HTTP code : 200
- Response headers
```
content-length: 284
content-type: application/json; charset=utf-8 
```
- Response body
```
{
  "challengeId": "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..zqqqIXMhc6AOwSCsywyQdA.38OnwQ6WdZS_BhY_Pnz9PGk3YjvT1ySWDLnN7BVXkuehPEoiuG03d2lyYpLEb78ZUw1IgfY-q36Rg1nnbSywM-jsfEepN5EvE4j3z-OfdEk45qkPcEfUqR6qka_l91WqrItA8WKBrHszRhXyBZMRMQ.Nwys2n_XrJFQtZyJ2Fx0QW1vKHledt47Jts-uyor8Xc"
}
```


### Step 2 / GET quiz question

**Request example :**
```
curl -X 'GET' \
  'http://localhost:3000/api/v1/challenge/eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..n4ORyjLRpvq4VvMgOvkbgQ.Vif7UEmXjhj1VwW69igq1wgHATadmtyAA_HgK7i7DL4rVT5OzK_0_xOnjUzfxg3r7W5liisfZqCqEm6rfCtydoQDRl5m2WJy2Ce3rogvps92aatCzmD5bcuncufLTxy6jLP8nVIF9xxNp9k6QhkLhQ.CK53_DVXnFJ24KIKYcVDMPVNZG_q6Kzl0KlGFt9sUKs' \
  -H 'accept: application/json'
```

**Response :**
- HTTP code : 200	
- Response headers
```
content-length: 41 
content-type: application/json; charset=utf-8 
```
- Response body
```
{
  "question": "quel nombre est après 58 ?"
}
```

### Step 3 / format quiz response

The response is formated as a JSON encoded in base 64.

The JSON has one unique field: response of type integer.

Formating the response :
```
$ node dev/utils/prep_base64.cjs response 59
eyJyZXNwb25zZSI6NTl9
{ response: 59 }
```

### Step 4 / test the response

**Request example :**
```
curl -X 'GET' \
  'http://localhost:3000/api/v1/challenge/eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..n4ORyjLRpvq4VvMgOvkbgQ.Vif7UEmXjhj1VwW69igq1wgHATadmtyAA_HgK7i7DL4rVT5OzK_0_xOnjUzfxg3r7W5liisfZqCqEm6rfCtydoQDRl5m2WJy2Ce3rogvps92aatCzmD5bcuncufLTxy6jLP8nVIF9xxNp9k6QhkLhQ.CK53_DVXnFJ24KIKYcVDMPVNZG_q6Kzl0KlGFt9sUKs/attempt?value=eyJyZXNwb25zZSI6NTl9' \
  -H 'accept: application/json'
```

**Response :**

**IN CASE OF SUCCESS :**

- HTTP code : 200	
- Response headers
```
content-length: 32
content-type: application/json; charset=utf-8 
```
- Response body
```
{
  "result": true,
  "msg": "is human"
}
```

**IN CASE OF FAILURE :**

- HTTP code : 200	
- Response headers
```
content-length: 32
content-type: application/json; charset=utf-8 
```
- Response body
```
{
  "result": false,
  "msg": "not human"
}
```

### Step 4 / validation (mandatory : API Key of the application)

**Request :**
```
curl -X 'GET' \
  'http://localhost:3000/api/v1/challenge/eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2Q0JDLUhTNTEyIn0..n4ORyjLRpvq4VvMgOvkbgQ.Vif7UEmXjhj1VwW69igq1wgHATadmtyAA_HgK7i7DL4rVT5OzK_0_xOnjUzfxg3r7W5liisfZqCqEm6rfCtydoQDRl5m2WJy2Ce3rogvps92aatCzmD5bcuncufLTxy6jLP8nVIF9xxNp9k6QhkLhQ.CK53_DVXnFJ24KIKYcVDMPVNZG_q6Kzl0KlGFt9sUKs/validation' \
  -H 'accept: application/json' \
  -H 'x-api-key: mdpApp1' \
  -H 'x-app-id: application1'
```

**Response :**
- HTTP code : 200	
- Response headers
```
  content-length: 174
  content-type: application/json; charset=utf-8
```
- Response body
```
{
  "result": true,
  "msg": {
    "type": "quiz",
    "ip": "::ffff:127.0.0.1",
    "success": true,
    "attempts": 1,
    "available": true,
    "begin": "2024-07-22T21:29:26.527Z",
    "end": "2024-07-22T21:30:28.133Z"
  }
}
```

**Response parameter** | **definition** 
----- | -----
result | true : success, false: failure
type | challenge type (kingpin, quiz)
ip | client IP
success | true: success, false: failure
attempts | number of attempts (> 1 forces success to false)
available | waiting for attempt or attempt succeeded
begin | creation timestamp of the challenge
end | timestamp of the successful attempt or null
