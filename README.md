# Web3 Referral System

Memberships that people hold in their own wallet, and a referral program that pays the moment someone joins.

- A member pays in an ERC-20 token and receives a membership card (an NFT) that ends by itself after 30 days.
- Whoever invited them is paid in the same transaction, along with the two people above. The defaults are 5%, 3% and 1%.
- The same three people are paid again on every renewal.
- A React site covers joining, renewing, inviting, and seeing everyone you brought in. It comes with 24 short lessons: three courses are open to everyone, three open with a live membership.

## Contracts

| Contract | What it does |
| --- | --- |
| `Referral` | Takes payments, pays referrers, answers the site's questions. |
| `SubscriptionNFT` | The membership card. Holds the end date and the length of a membership. |
| `ReferralStorage` | Members and who invited them. It stays in place when `Referral` is replaced. |
| `ReferralToken` | REF, the ERC-20 used for payment. Any standard ERC-20 works in its place once the prices are set for it. |
| `TradingUpdates` | Trade posts that cannot be edited or deleted later. |

How it behaves:

- Renewing early adds 30 days to the time that is left. Renewing late starts from today.
- A member whose time has ended earns nothing until they renew. The people above them are still paid their own share.
- The card belongs to one wallet and cannot be transferred.
- Members can approve automatic renewals. An approved keeper can charge them only after the membership has ended, so nobody pays twice for the same days.

## Run it on your computer

You need Node 20 or newer and a browser wallet. No real money is involved.

```sh
git clone https://github.com/ya1-oa/web3-referral-system
cd web3-referral-system
npm install
npm run chain          # leave this running
```

In a second terminal:

```sh
npm run deploy:local   # deploys, connects everything, prints an invite link
npm run dev            # http://localhost:5173
```

The deploy script signs up one member and prints their invite link. Import the key of account #2 from the first terminal into your wallet, open the link, and join. The member is paid as soon as you do.

## Test

```sh
npm test               # 33 tests
npm run build          # typecheck and production build
npm run lint
```

## How it is protected

- **Rewards are always covered.** Each reward comes out of the payment that caused it, in the same transaction. The rates can never add up to more than that payment, so the owner can withdraw profit at any time without leaving a referrer unpaid.
- **Status is read live.** Whether someone is a member is worked out from the end date at the moment of the call, never from a saved flag.
- **Payments are exact.** Transfers go through OpenZeppelin's `SafeERC20`, tokens that keep a fee are refused, and functions that move tokens are guarded against reentrancy. The site approves the exact price and nothing more.
- **Roles are narrow.** Only `Referral` can mint or renew a card and write to storage. In `TradingUpdates`, admins choose editors and only editors post.
- **Lists come in pages.** Referral trees, invited people and posts are read a page at a time, so a long list never has to fit in one call.

## Deploy

```sh
cp .env.example .env     # add POLYGON_PRIVATE_KEY
npm run deploy:polygon
```

Copy the `VITE_` lines it prints into `.env` and run `npm run build`. With none set, the site uses an earlier deployment on Polygon.

The deploying wallet becomes the owner. It can change prices, reward rates and the length of a membership for future payments, approve keepers, and withdraw profit, so use a multisig and have the contracts audited before real money goes through them.

| To change | Call on `Referral` |
| --- | --- |
| Price to join or renew | `updateRegistrationAmount`, `updateSubscriptionAmount` |
| Length of a membership | `updateSubscriptionDuration(seconds)` |
| Reward rates (500 is 5%) | `updateReferralRewards([500, 300, 100])` |
| Where profit goes | `updatePayout`, then `payoutProfit` |
| Who may renew for members | `setKeeper(address, true)` |

To replace `Referral` and keep every member: deploy the new one, call `migrateStorage(new)` on the old one, then `setReferralContract(new)` on `SubscriptionNFT` and `setReferralStorage(storage)` on the new one.

## Use it in your own app

```ts
const active = await publicClient.readContract({
  address: REFERRAL,
  abi: parseAbi(['function checkSubscriptionStatus(address user) view returns (bool)']),
  functionName: 'checkSubscriptionStatus',
  args: [visitor],
});
```

Built with Solidity 0.8.28, OpenZeppelin 5, Hardhat, React, TypeScript, viem and Tailwind.

## License

MIT
