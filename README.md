# Key Copy

## Setup
1. In the Firebase console, create a project and add a Web app.
2. Authentication → Sign-in method: enable Email/Password and Google.
3. Authentication → Settings → Authorized domains: add `localhost` if it is missing, and later your live domain.
4. Firestore Database: create it, then paste `firestore.rules` into the Rules tab and publish.
5. Copy `.env.example` to `.env` and fill in the values from your Web app config.
6. `npm install && npm run dev`

## Data
`key-copy/users/{uid}/apps` is one document per user (1 MB limit). Each field is an app: `name`, `tags[]`, `accounts[{ id, label, keys[{ id, name, value }] }]`

## Security
Rules limit each user to their own data. Secret values are NOT end-to-end encrypted: anyone with admin access to the Firebase project can read them.
