# IoT Dashboard + Sensor-Aware Chatbot

A frontend-only prototype that:
- Shows an agricultural IoT dashboard with simulated sensors
- Provides a chatbot that answers questions using Gemini, grounded in the current sensor context

## Quick Start

1) Prerequisites
- Node 18+
- npm

2) Configure Gemini API key
- Create a key in Google AI Studio and restrict it to your local/dev domain
  - https://ai.google.dev/gemini-api/docs/api-key
- Create a `.env.local` file at the project root with:

```
NEXT_PUBLIC_GEMINI_API_KEY=your_api_key_here
```

3) Run the app
```
npm run dev
```
Open http://localhost:3000.

- Home page: Chatbot (uses live sensor context from the dashboard hook)
- Dashboard: Charts and stats; link available from the chat page

## How the chatbot works
- The chat UI builds a concise summary of current sensors from `useRealtimeData` and sends it as context to Gemini via the public REST API.
- If the API key is missing or a network error occurs, it falls back to a local heuristic response.

Security note: This is a frontend-only prototype. Use HTTP referrer restrictions on the API key. For production, route through a server and store secrets server-side.

## Using real sensors (ESP32) with Firebase (optional)
This project currently simulates sensor data. To switch to real sensors:

1) ESP32 → Firebase
- Choose a database: Firestore or Realtime Database
- From ESP32, publish data via HTTPS REST (or MQTT → Cloud Function) including fields like `name`, `temp`, `humidity`, `battery`, `status`, `timestamp`.
- Example Firestore document shape (collection `sensor_readings`):
```
{
  id: 1,
  name: "Field A - North",
  temp: 24.5,
  humidity: 68,
  battery: 85,
  status: "online",
  timestamp: 1710000000000
}
```

2) Frontend → read Firebase
- Install SDKs (requires enough disk space):
```
npm install firebase --legacy-peer-deps
```
- Initialize in a client module (e.g., `lib/firebase.client.ts`) with your config.
- Replace the simulated data in `hooks/use-realtime-data.ts` with a listener that maps Firebase docs into the `SensorData` shape used by the UI.

3) Keep the chat grounded
- The chat already consumes `useRealtimeData`. Once the hook reads from Firebase, Gemini receives real values in its prompt automatically.

## Notes
- Model endpoint used: `gemini-1.5-flash` via public REST. You can change the model name in `app/page.tsx`.
- For Vertex AI-private projects, move the call to a server route and use application default credentials; do not expose service keys in the client.

## Troubleshooting
- If dependencies fail to install due to disk space, clear space and retry.
- If chat says the key is missing, ensure `.env.local` is created and dev server restarted.

test
