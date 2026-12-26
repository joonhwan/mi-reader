# Payment retry design

How we avoid losing orders when the payment gateway is slow or drops the connection.

## 1. Retry policy

Retry up to 3 times on failure. Start with a one-second delay and double it each time.

| Response | Action |
|---|---|
| Timeout | Retry |
| Insufficient funds | Fail right away |
| Maintenance | Retry in 10 minutes |

> [!WARNING]
> Always send the idempotency key so an order is never charged twice.

## 2. Flow

```mermaid
flowchart LR
  A[Order] --> B[Charge]
  B -->|OK| C[Done]
  B -->|Timeout| D[Queue]
  D --> B
```

## 3. Implementation

```ts
export async function pay(order: Order) {
  return retry(() => gateway.charge(order), { times: 3 });
}
```

## 4. To do

- [x] Add the idempotency key
- [ ] Alert on a growing queue
