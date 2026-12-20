LUDO NAIRA — SUPABASE-CONNECTED ONLINE ROOM PROTOTYPE

WHAT IS INCLUDED
- Mobile-first Ludo Naira interface and installable PWA files
- Supabase email/password account registration and sign-in
- Player profile creation/update
- Real free 2-player and 4-player room creation
- Join a waiting room using its room code
- Available-room list with current seat counts
- Live room/player updates using Supabase Realtime
- Ready button for players in a room
- Local practice Ludo board and sample leaderboard
- Demo wallet; no financial transactions

SUPABASE PROJECT
Project: Ludo Naira
Project ref: dtimabcymusyqamwjurf
The browser uses the project's publishable key. Never put a service-role or secret key in browser code.

IMPORTANT LIMITATIONS
The multiplayer room/lobby flow is connected, but the Ludo board itself is not yet synchronized between players. Dice rolls and moves are still local practice actions and are NOT server-authoritative. Do not use this build for competitive or cash games.
Wallet balances, deposits, entry fees, prize payouts and withdrawals are disabled.
Before any real-money feature, obtain legal/regulatory guidance for Nigeria, verify licensing/approvals, age checks, responsible-play protections, anti-fraud controls, dispute handling and payment-provider approval. Use a server-side ledger and trusted server-side game validation.

HOW TO TEST
1. Upload the extracted Ludo_Naira folder to an HTTPS static host.
2. Open the hosted site on Android Chrome.
3. Create an account with an email address and password. If email confirmation is enabled, confirm your email first.
4. Sign in, open Free Match, and create a 2-player room.
5. On another phone/browser, create a different account and join using the room code.
6. Both players should see room membership updates. The practice board is not yet shared online.

NEXT DEVELOPMENT STEP
Build and test a server-authoritative multiplayer game engine that validates turn order, dice, legal moves, captures, finish state and reconnects, then synchronize the board with Realtime.
