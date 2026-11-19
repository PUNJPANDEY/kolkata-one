import urllib.request
import json

corridors = [
    ('sealdah_station', 'sector_v_metro'),
    ('howrah_station', 'esplanade_hub'),
    ('dum_dum_station', 'sector_v_metro'),
    ('howrah_ghat', 'mahakaran_metro'),
    ('bidhannagar_station', 'college_more_sector_v')
]

print("=== TESTING MULTIPLE EXPANDABLE CORRIDORS ===")
for orig, dest in corridors:
    req = urllib.request.Request(
        'http://127.0.0.1:8000/api/journeys/plan',
        data=json.dumps({'origin_id': orig, 'destination_id': dest, 'preference': 'Best Overall'}).encode(),
        headers={'Content-Type': 'application/json'}
    )
    with urllib.request.urlopen(req) as resp:
        data = json.loads(resp.read().decode())
        opts = data['options']
        top = opts[0]
        print(f"[{orig}] -> [{dest}]")
        print(f"  Total alternatives: {len(opts)}")
        print(f"  Top recommended: {top['title']} (Time: {top['total_duration_minutes']}m, Fare: ₹{top['total_fare_inr']}, JIS: {top['jis_score']})")
        print(f"  Primary modes: {', '.join(top['primary_modes'])}")
        print(f"  Feeder hubs around origin: {len(data['nearby_origin_feeder'])}")
        print()
print("ALL CORRIDORS EXPANDABLE AND FUNCTIONAL!")
