# Main flows

Short map of how the modules connect. The steps come from the official program pages. Lines marked "(inference)" are my reading of several pages together, so check them with your supervisor or Realta.

## 1. Guest stay (Front Office)

1. `HTT01110` FIT Reservation: make the reservation. Walk-in guest: `HTT01130`. Group: `HTT11110`.
2. `HTT01510` Rapid Room Assignment, or `HTT01102` FIT Reception Function: assign a room.
3. `HKT00100` Room Status Update: housekeeping sets the room to a clean status.
4. `HTT01102`: Check In, then Print Key.
5. `HTT01102` > Folio: Additional Charge, POS Charge, Payment, Refund, Transfer Transaction.
6. `HTT01102` or `HTT03520` Rapid Check Out: the folio balance must be zero.

Undo: `HTT03220` Cancel Room Check In, `HTT03510` Cancel Room Check Out.
Money before arrival: `CST00800` Receive Advance Deposit, later `CST00810` Close Advance Deposit.
Guest does not come: `HTT21000` Cancel & No Show Charge.

## 2. Restaurant (Point of Sales)

1. `CST00100` Open Cashier. Without an open cashier, an outlet transaction cannot start.
2. `PST00200` Restaurant Transaction: Add New, add items, Print Kitchen, Print Bill, Settle.
3. The kitchen follows orders in `PST01100` Kitchen Activity. `PST01000` New Order Monitoring can print an order again.
4. Settle to a room puts the bill into the guest folio. (inference)

Kitchen print setup for IT: `PSM01000` Kitchen holds the Printer Id and the Print check box. It relates to `PSM00700` Outlet Master.

## 3. Night (Night Audit)

The order is fixed.

1. `NAB00100` Close Day. The program shows a list of open items: arrivals, departures, bills, cashiers. Solve them first.
2. `NAB01100` Rhapsody Backup.
3. `HTB00100` Room Charge Update. It runs after Close Day and Backup, and before Night Audit.
4. `NAB00300` Night Audit Process.
5. `NAB01200` Download Night Audit Report.

Wrong close day: `NAB00200` Cancel Close Day. Read its conditions first.
Guest leaves early after the night: `HTB00200` Advance Room.

## 4. Revenue to accounting (Income Audit)

1. `IAT00100` Income Audit Correction: correct the journal if needed.
2. `IAB00100` Income Audit Transfer to GL. Only a transaction with equal debit and credit can go.

## 5. Buying (Purchasing, Inventory, Accounts Payable)

1. `PJT00110` Purchase Request: Add New, Undraft.
2. `PJT00190` PR Approval.
3. `PJT01210` Purchase Order from the request, Undraft, then `PJT01290` PO Approval.
4. `PJT02100` Receiving Record from the order: Undraft, Approve, Commit. Stock goes up. (inference)
5. `PJT02200` Purchase Invoice from the receiving record: Undraft, Approve, Commit.
6. `CBT01400` Wire Transfer Payment To Supplier, or `CBT00400` for cash, `CBT02400` for check.

Daily kitchen goods use `PJT00120` Market List. Store goods use `ICT01100` Store Requisition, `ICT01310` approval, then `ICT02100` Inventory Transfer. Count: `ICT04100` Stock Take.

## 6. Journals to General Ledger

1. Each module sends its journals: `APB01100`, `CBB01100`, `ICB01100`, `PJB01100`.
2. `GLB01100` Process Sub Module Journal puts them into GL.
3. Manual journal: `GLT00100` Journal Entry: Submit, then Commit.
4. Reports: `GLR00400` Trial Balance, `GLR00200` ledger, `GLR01200` financial report.

## 7. Month end

1. `FAB00100` automatic depreciation, `GLB00100` recurring journals.
2. Send and process all module journals (flow 6).
3. Each module: Soft Close, check To Do List, then Close. Example: `APB00100`, then `APB00200`.
4. GL last: `GLB09100` Soft Close, then `GLB09900` Close.

Soft close can be cancelled with Cancel Last Soft Close. A closed period stops new transactions in that period.

## 8. IT support quick answers

| Problem | Open | What to do |
|---|---|---|
| Data is locked by another user | `SAM01300` User Locking | Ask the user to close the program. If it is stuck, End Task |
| User is "already logged in" after a crash | `SAM01500` Login Monitoring | End Task for that user |
| Forgot password | `SAM01200` User Profile | Reset Password. It works only when the policy in `SAM01400` is By User or None |
| Account locked after wrong passwords | `SAM01400` Security Profile | Account lockout policy sets the number of tries and the lock time |
| Program is not in the menu | `SAM01100` Menu Access, `SAM01200` | Check the programs in the menu, then the menu of the user (Assign to Company) |
| New user | `SAM01200` | Add New, then Assign to Company with company and menu |
| User is not allowed to open cashier | `CSM00100` | Check the cashier setup |
| Kitchen does not print | `PSM01000` Kitchen | Compare Printer Id with the Windows printer name, check the Print box, then test the printer |
| Order must print again | `PST00200` Reprint Kitchen, `PST01000` | Reprint only, do not input the order again |
| Room must not be sold | `HKT00200` Maintenance Room | Add New with dates. Release it after the repair |
| Who changed this data | Changes button in the program, `SAI00100` Program History | Read the user and time |

These steps change live data in the hotel. Do them in production only with permission. Practise them in Realta Lab first.

## 9. Group and event

1. `SMT00100` Sales Call, then `SMM00110` Company: record the customer.
2. Rooms: `HTT11101` Hotel Group Reservation, `HTT11110` Group Reservation, then `HTT06100` Reservation With Rooming List for the names.
3. Arrival: `HTT11102` Hotel Group Reception.
4. Event: `BQI00100` Venue Availability, then `BQT01200` Banquet Reservation Entry.
5. `BQR00500` Event Order tells each department what to prepare. (inference)
6. `BQT01102` Banquet Operation Function: run the event and its folio.

## 10. A company pays later (City Ledger)

1. `HTT01102` FIT Reception Function: Payment with City Ledger.
2. `CSR00300` City Ledger Transfer shows these payments.
3. After the night audit and income audit, accounting sees the debt in `ART00100` Customer Transaction. (inference)
4. `ARR01200` Print Statement Of Account: send it to the customer. `ARR01100` AR Age Analysis shows who is late.
5. `CBT01300` Wire Transfer Receive From Customer: the customer pays.

## 11. Menu, recipe and stock

1. `GSM04300` Product Master: the ingredient.
2. `RCM00600` Recipe Master: the ingredients of one dish.
3. `PSM00500` Service Table and `PSM00700` Outlet Master: the menu item and where it is sold.
4. `RCM00800` Recipe In Outlet Service: connect the dish to the menu item.
5. `RCM00900` Recipe Inventory Deduction: choose what a sale cuts from stock.
6. `ICR06100` FB Reconciliation compares the use with the sales.

## 12. Fixed asset

1. `FAT00100` Acquisition: record the asset.
2. `FAT00200` Asset Manager: see and manage it. `FAR01600` prints the label.
3. `FAB00100` FA Automatic Depreciation: each month.
4. `FAB00200` FA Physical Count, then `FAR04100` for the differences.
5. `FAT00700` Discard or `FAT00800` FA Sale: the end of the asset.

## 13. User and approval setup (IT)

1. `SAM01100` Menu Access: make a menu with programs and rights.
2. `SAM01200` User Profile: make the user, then assign the company and the menu.
3. `GSM05010` Approval Position Table: make the position.
4. `GSM00900` Transaction Approval Position: put the users in the position.
5. `GSM01000` Transaction Master: choose who approves each transaction, and its number format.

If nobody can approve a document, check steps 3 to 5. (inference)

## 14. Corrections

Choose the way by one question: is it still open, or is it already in the books?

1. A document is a draft or waits for approval: Undo Submit or Draft, then Edit.
2. A document is committed, but the journal is not in GL: Undo Commit, then correct it.
3. The journal is in GL: never change it. Make a new journal with the opposite amount.
4. Guest folio, today: Correction. Guest folio, an older date: Rebate, and the outlet charge has its own POS Rebate. (inference)
5. The guest is checked out and an outlet bill was wrong: make a non resident folio in `HST00420`, then `PST00400` Outlet Rebate For Adjustment, then Refund.
6. The paid bill has a wrong payment type: `PST00600`. Wrong department or officer: `PST00500`. Wrong number of persons: `PST00700`.
7. A supplier invoice is too high: `APT00400` Supplier Credit Note, then `APT01100` allocates it to the invoice. Too low: `APT00500` Supplier Debit Note.

## 15. No show, cancel and deposit

1. `HTT01102` No Show for a guest who did not come, or Cancel Rsv for a guest who called.
2. `HTT21000` Cancel & No Show Charge: post the charge of the contract. An event uses `BQT11100`.
3. `CST00810` Close Advance Deposit: return the money, or keep it as income.

## 16. Club membership

1. `MBT00300` Individual, `MBT00100` Corporate, `MBT00200` Nominee, `MBT00400` Supplementary: register the member.
2. `MBT04000` makes the invoices of the period. Accounting receives the money in `CBT01300`.
3. `MBT02600` Renewal Suggestion makes the renewal invoice, and `MBT02700` shows if it is paid.
4. The member does not pay: `MBT02200` Suspension Suggestion. After the payment: `MBT02300` Activation.
5. Changes: leave `MBT01100`, lease `MBT01200`, transfer `MBT01300`, nominee `MBT01400`, class `MBT01500`, expired date `MBT01800`.
6. The end: `MBT02400` Termination.

## 17. Golf and driving range

1. `GFT00100` Golf Reservation, then `GFT03000` Caddy Booking.
2. Arrival: `GFT00200` Bag Drop, `GFT00350` Check In, `GFT00500` Locker, `GFT07000` Cart.
3. Play: `GFT00700` Start and Finish. Food goes to the golf folio with `GFT04000`.
4. End: `GFT00650` Caddy Rating, `GFT00950` Folio Settlement, `GFT01000` Player Check Out.
5. Somebody pays for another player: `GFT00900` Folio Transfer.
6. Driving range: `DRT02100` Bay Status, `DRT01100` Schedule for check in, payment and check out. A broken bay: `DRT00100`.
