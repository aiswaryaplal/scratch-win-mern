# Scratch & Win MERN

## Requirements
- Node.js 18+ and MongoDB running locally.
- Two terminals in VS Code.

## Server
```bash
cd server
npm install
```
Copy `.env.example` to `.env` (the default local MongoDB URI works if MongoDB is running), then:
```bash
npm run seed
npm run dev
```
API: http://localhost:5000/api/health

## Client
In a second terminal:
```bash
cd client
npm install
npm run dev
```
Open http://localhost:5173

## Demo accounts
- Admin: `admin@scratchwin.com` / `Admin@123`
- Counter: `counter@scratchwin.com` / `Counter@123`

## Admin navigation
Dashboard, Campaigns, Gifts, Scratch Numbers (including additional batches), Transactions, Daily Reports, and Staff reports. Reports and transactions are calculated from transaction records. Gift quantities and allocations are locked after card allocation to protect the mapping printed on physical cards; create an additional batch to allocate more cards and gifts.

## Important notes
- Each card has a unique number within its campaign; campaign cards are numbered 001–999 in this version.
- WIN/LOSE is determined by the stored card record, never by counter staff input.
- Cards are processed once; duplicate processing is rejected.
- `PENDING` means not yet processed at the counter. The app cannot know whether a customer has physically scratched a card.
- For production use, configure a strong `JWT_SECRET`, HTTPS, database backups, access controls and MongoDB replica-set transactions. Test all workflows with non-production data before a live campaign.
