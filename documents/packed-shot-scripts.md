# Packed shot scripts

A shot script says at the top how it is written. Plain, it says nothing; packed, it says
`"packed": "delta1"`, and the per-point arrays of tracks and poses are integers: each value on a stated quantum, the
first whole, each after it the difference from the one before.

```json
{ "packed": "delta1", "shots": [ { "type": "track",
  "path": [[1416923735, 427739275, 18125], [377, -123, 152], "..."],
  "speeds_mps": [12800, 0, 0, -3800, "..."] } ] }
```

The quanta are the precisions the compiler itself writes, bar longitude and latitude, which packing rounds
to 1e-7 degrees (about a centimetre):

| array | quantum |
| --- | --- |
| path longitude, latitude | 1e-7 degrees |
| path height | 0.001 m |
| `leads_m`, `drops_m`, `timing.s` | 0.01 m |
| `speeds_mps` | 1 m/s |
| `timing.t` | 0.001 s |
| `poses` eyes: longitude, latitude | 1e-7 degrees |
| `poses` eyes: height | 0.01 m |
| `poses` eyes: bearing, pitch | 0.001 degrees |

`parseShotScript` unpacks before it reads, so the player, the checks and the tools see the same shots either
way, and nothing downstream knows the packing exists. Tracks and `poses` shots (their eyes, column by
column) are packed; the other shots carry no per-point arrays. Packing is the compiler's side of the bargain: `packShotScript` in the library, or
`michiyuki compile --pack`. A reader needs no flag and no new code beyond the library itself.

## Why

The New Chitose to Haneda tour is one aeroplane ride: 223,180 track points, and a plain script of
12,209,051 bytes — too large to push to GitHub in one request, and heavy for a page to fetch. The weight was
not the JSON. It was repetition inside the values: absolute coordinates to seven decimals at every point,
speed caps held for thousands of points, leads moving a centimetre a point. Measured by field:

| field | plain | packed |
| --- | ---: | ---: |
| path | 7,401,004 | 3,397,015 |
| speeds_mps | 1,173,654 | 510,679 |
| leads_m | 1,931,581 | 721,784 |
| drops_m | 1,699,537 | 641,756 |
| **script** | **12,209,051** | **5,274,516** |

The packed script parses to the same path at every point of that tour, and to the same 1,449.7 s.

A fixed-width binary form of the same values was costed before this was built: about 4.46 MB against the
packed JSON's 5.27 MB. The difference did not pay for what a binary form costs a shot script — it stops
being data a person can read, diff and repair by hand, and the format gains a parser, an encoding version
and an endianness of its own. JSON with the repetition taken out keeps the script a script.
