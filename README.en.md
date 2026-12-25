[![Shimetoko · Checkout for small shops. Tablet checkout and phone receipt views](docs/screenshots/hero.en.png)](https://shimetoko.tsukasa-art.com/)

**[Try demo](https://shimetoko.tsukasa-art.com/)** · [日本語](README.md) · [Develop](docs/development.md) · [Design](docs/README.md)

# From my mother’s salon

At my mother’s hair salon, she entered each price into a calculator and typed the total into the register. After seeing how easy it was to mistype an amount, I built a prototype in about a week. She could select services and products to calculate the total.

Shimetoko is a demo based on the checkout app used at her salon. On one phone, you can show a customer how a discount affected the bill or correct one person’s order while keeping a shared bill together.

The demo is in Japanese. It uses sample orders, requires no login and takes no real payments. Reloading resets orders and sales history.

## Try a checkout

<p>
  <img src="docs/screenshots/order.png" width="32%" alt="A haircut and hair coloring total ¥9,400">
  <img src="docs/screenshots/bill.png" width="32%" alt="Customer view showing the haircut discounted from ¥4,800 to ¥2,800">
  <img src="docs/screenshots/payment.png" width="32%" alt="Cash payment of ¥10,000 with ¥600 in change">
</p>

1. Select **明細を見せる** to show the customer how the haircut discount brings the total to **¥9,400**. Tap **レジに戻る** to return.
2. Open **お会計** on mobile. Choose **2名まとめて** to include the second customer's shampoo for a total of **¥10,400**. Switch back to **この方だけ** to keep the two orders separate.
3. Choose **10,000円**, check the **¥600** change and confirm. Select **会計を取り消して修正** to reopen the order with its items intact.

To try the barcode reader, select **商品 → 読取 → サンプル画像で試す**. Images stay in the browser.

## Keeping the total readable

In an early prototype, enlarging the text pushed the last **0** in **¥9,400** onto a new line. I kept the digits together and moved the total label below the customer number.

| Before | After |
| :---: | :---: |
| <img src="docs/pocket/article/before.png" width="250" alt="The final zero wraps to a second line"> | <img src="docs/pocket/article/after.png" width="250" alt="The entire total fits on one line"> |

[Text scaling notes in Japanese](docs/pocket/article/draft.md) · [Layout CSS](src/styles/reflow.css)

## What changes when two people pay together?

The first customer's **¥9,400** plus **¥1,000** for the second customer's shampoo comes to **¥10,400**. The orders stay separate. Only the set of people paying changes.

![React sends the checkout action. TypeScript updates the payment scope and calculates ¥10,400 for both the checkout screen and the customer receipt.](docs/diagrams/architecture.en.svg)

[The React UI](src/ui/App.tsx) manages orders with `useReducer`. In the [checkout logic](src/domain/register.ts), `reduce` updates who pays and `summary` calculates each customer's discounts before adding the bills. One customer's hair color service never discounts someone else's haircut.

## Why Undo cannot erase a sale

If you add one shampoo too many for the next customer, Undo should remove just that extra bottle. Each completed sale leaves a marker in the edit history. Undo stops at that marker.

![Undo reverses edits. Pay records the sale and Next advances to another order. Correct and CancelSale reverse the last sale and restore its order.](docs/diagrams/checkout.en.svg)

- **Still on the receipt screen?** [会計を取り消して修正](src/ui/Ticket.tsx) reverses the last sale and restores the order.
- **Already serving the next customer?** Undo any later edits. The button changes to [前の会計を取消](src/ui/App.tsx). Check the customer and amount before confirming the reversal.

Editing the order changes its `revision`. A payment request for an older revision is rejected even if the total returns to the same amount. Once a sale is recorded, `done` blocks a second tap. [Read the checkout and reversal tests](src/domain/register.test.ts)

## On a phone

- [The checkout screen](src/ui/Ticket.tsx) retains the cash amount for the same order as [CSS](src/styles/reflow.css) adapts to larger text and screen rotation.
- The [barcode reader](src/ui/Reader.tsx) loads zxing-wasm on the first scan.

## Run locally

Use Node.js 24 and npm from the repository root. Open the URL printed by Vite. No account or environment variables are required.

```sh
npm ci
npm run dev
```

## Verify

```sh
npm test
npm run build
npx playwright install chromium webkit
npm run verify
```

[Unit tests](src/domain/register.test.ts) cover totals and order transitions. [Browser tests](scripts/verify.cjs) exercise checkout, text scaling and viewport changes. See the [development notes](docs/development.md) for timing measurements and iPhone checks.

[Earlier Salon Register demo](legacy/README.en.md) includes a sign-in screen and persistent browser storage. Deploy only the root build output in `dist/`.
